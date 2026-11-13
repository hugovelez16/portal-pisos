/**
 * Reglas de Apunte recurrente (docs/dominio/recurrente.md). Funciones puras: sin I/O.
 * Las fechas son `AAAA-MM-DD`: se comparan como texto.
 */
import { isLeaseActive } from "./lease";
import type { Periodicity } from "./service-contract";

/** R-REC-08: meses de cada periodicidad de R-SRV-12. */
export const PERIOD_MONTHS: Record<Periodicity, number> = {
  monthly: 1,
  bimonthly: 2,
  quarterly: 3,
  semiannual: 6,
  annual: 12,
};

/** Tope de vueltas al recorrer la serie: 100 años de ocurrencias mensuales. */
const MAX_STEPS = 1200;

export type Series = { startDate: string; dayOfMonth: number; periodicity: Periodicity };

type LeaseDates = { startDate: string; endDate: string; terminationDate: string | null };

export type TemplateState = Series & {
  nextDate: string;
  endDate: string | null;
  paused: boolean;
  propertyArchived: boolean;
  /** `endDate` del contrato de servicio enlazado; `null` si no hay contrato o no tiene baja. */
  serviceContractEndDate: string | null;
  /** Fechas del contrato de alquiler enlazado; `null` si no hay. */
  lease: LeaseDates | null;
};

function parts(iso: string): [number, number, number] {
  const [year, month, day] = iso.split("-").map(Number);
  return [year!, month!, day!];
}

function lastDayOfMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/** R-REC-09: entero de 1 a 31. */
export function isValidDayOfMonth(day: number): boolean {
  return Number.isInteger(day) && day >= 1 && day <= 31;
}

/** R-REC-09: el dia de `startDate` es `dayOfMonth` o el ultimo del mes si este es mas corto. */
export function startDateMatchesDay(startDate: string, dayOfMonth: number): boolean {
  const [year, month, day] = parts(startDate);
  return day === Math.min(dayOfMonth, lastDayOfMonth(year, month));
}

/** R-REC-10 */
export function validateTemplateDates(value: { startDate: string; endDate: string | null }): "end-before-start" | null {
  return value.endDate !== null && value.endDate < value.startDate ? "end-before-start" : null;
}

/** R-REC-12, R-MOV-38, R-ALQ-33: plantilla de alquiler. */
export function validateLeaseTemplate(value: {
  kind: string;
  periodicity: string;
  categoryCode: string | null;
  amountCents: number | null;
}): "not-income" | "not-monthly" | "not-rent" | "has-amount" | null {
  if (value.kind !== "income") return "not-income";
  if (value.periodicity !== "monthly") return "not-monthly";
  if (value.categoryCode !== "rent") return "not-rent";
  if (value.amountCents !== null) return "has-amount";
  return null;
}

/**
 * R-REC-14: ocurrencia n, siempre calculada desde `startDate`: mes de inicio mas n pasos, dia
 * `dayOfMonth` recortado al ultimo del mes. El recorte no se arrastra al mes siguiente.
 */
export function occurrenceDate(series: Series, n: number): string {
  const [year, month] = parts(series.startDate);
  const index = year * 12 + (month - 1) + n * PERIOD_MONTHS[series.periodicity];
  const y = Math.floor(index / 12);
  const m = (index % 12) + 1;
  return `${y}-${pad(m)}-${pad(Math.min(series.dayOfMonth, lastDayOfMonth(y, m)))}`;
}

/** Primera ocurrencia que cumple `accept`; `null` si no hay ninguna dentro del tope. */
function firstOccurrence(series: Series, accept: (date: string) => boolean): string | null {
  for (let n = 0; n < MAX_STEPS; n++) {
    const date = occurrenceDate(series, n);
    if (accept(date)) return date;
  }
  return null;
}

/** R-REC-22, R-REC-23: ocurrencia siguiente a `date`. */
export function nextDateAfter(series: Series, date: string): string {
  return firstOccurrence(series, (candidate) => candidate > date) ?? date;
}

/** R-REC-16: primera ocurrencia de la serie nueva igual o posterior al `nextDate` anterior. */
export function nextDateAfterEdit(series: Series, previousNextDate: string): string {
  return firstOccurrence(series, (candidate) => candidate >= previousNextDate) ?? previousNextDate;
}

/** R-REC-17: condiciones para proponer la ocurrencia `date`. */
export function isProposable(template: TemplateState, date: string, today: string): boolean {
  if (date > today || date < template.nextDate) return false;
  if (template.paused || template.propertyArchived) return false;
  if (template.endDate !== null && date > template.endDate) return false;
  if (template.serviceContractEndDate !== null && template.serviceContractEndDate < date) return false;
  if (template.lease !== null && !isLeaseActive(template.lease, date)) return false;
  return true;
}

/** R-REC-17, R-REC-18: ocurrencias propuestas desde `nextDate` hasta hoy, en orden, una por periodo. */
export function pendingDates(template: TemplateState, today: string): string[] {
  if (template.paused || template.propertyArchived) return [];
  const dates: string[] = [];
  for (let n = 0; n < MAX_STEPS; n++) {
    const date = occurrenceDate(template, n);
    if (date > today) break;
    if (template.endDate !== null && date > template.endDate) break;
    if (isProposable(template, date, today)) dates.push(date);
  }
  return dates;
}

/**
 * R-REC-18, R-REC-22: solo se confirma u omite la pendiente mas antigua. Devuelve el `nextDate`
 * nuevo, la ocurrencia siguiente a la confirmada (R-REC-23).
 */
export function validateClaim(template: TemplateState, date: string, today: string): { ok: true; nextDate: string } | { ok: false } {
  const [oldest] = pendingDates(template, today);
  if (oldest === undefined || oldest !== date) return { ok: false };
  return { ok: true, nextDate: nextDateAfter(template, date) };
}

export type PendingSource = TemplateState & {
  id: string;
  label: string;
  propertyId: string;
  propertyAlias: string;
  kind: "income" | "expense";
  /** Importe propuesto; en una plantilla de alquiler, el `baseRent` vigente (R-REC-24). */
  amountCents: number;
  leaseId: string | null;
};

export type Pending = {
  templateId: string;
  date: string;
  label: string;
  propertyId: string;
  propertyAlias: string;
  kind: "income" | "expense";
  amountCents: number;
  leaseId: string | null;
  /** R-REC-18: solo la mas antigua de cada plantilla admite Confirmar u Omitir. */
  actionable: boolean;
};

/** R-REC-18: todas las pendientes, por fecha; la mas antigua de cada plantilla es la accionable. */
export function collectPending(sources: readonly PendingSource[], today: string): Pending[] {
  const pending: Pending[] = [];
  for (const source of sources) {
    pendingDates(source, today).forEach((date, index) => {
      pending.push({
        templateId: source.id,
        date,
        label: source.label,
        propertyId: source.propertyId,
        propertyAlias: source.propertyAlias,
        kind: source.kind,
        amountCents: source.amountCents,
        leaseId: source.leaseId,
        actionable: index === 0,
      });
    });
  }
  return pending.sort((a, b) => a.date.localeCompare(b.date) || a.templateId.localeCompare(b.templateId));
}
