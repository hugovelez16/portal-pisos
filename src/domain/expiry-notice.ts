import { effectiveEndDate, isLeaseActive } from "./lease";
import { isServiceContractActive } from "./service-contract";

/** R-USR-46: valor por defecto y limites de `expiryNoticeDays`. */
export const EXPIRY_NOTICE_DEFAULT_DAYS = 60;
export const EXPIRY_NOTICE_MIN_DAYS = 7;
export const EXPIRY_NOTICE_MAX_DAYS = 180;

/** R-USR-46: entero entre 7 y 180, ambos incluidos. */
export function validateExpiryNoticeDays(days: number): boolean {
  return Number.isInteger(days) && days >= EXPIRY_NOTICE_MIN_DAYS && days <= EXPIRY_NOTICE_MAX_DAYS;
}

/** `name` es obligatorio y sin espacios al principio ni al final. Devuelve `null` si queda vacio. */
export function validateProfileName(name: string): string | null {
  const trimmed = name.trim();
  return trimmed === "" ? null : trimmed;
}

const DAY_MS = 86_400_000;

function toUtc(iso: string): number {
  const [year, month, day] = iso.split("-").map(Number);
  return Date.UTC(year!, month! - 1, day!);
}

/** Suma dias a una fecha `AAAA-MM-DD` (sin zonas horarias). */
export function addDays(iso: string, days: number): string {
  return new Date(toUtc(iso) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Dias desde `today` hasta `iso` (negativo si ya paso). */
export function daysUntil(iso: string, today: string): number {
  return Math.round((toUtc(iso) - toUtc(today)) / DAY_MS);
}

/** R-ALQ-36: la fecha de aviso de un contrato de alquiler vigente es su fin efectivo (R-ALQ-31). */
export function leaseNoticeDate(
  lease: { startDate: string; endDate: string; terminationDate: string | null },
  today: string,
): string | null {
  return isLeaseActive(lease, today) ? effectiveEndDate(lease) : null;
}

/** R-SRV-34: `renewalDate` y, si no hay, `endDate`; solo en contratos vigentes (R-SRV-16). */
export function serviceNoticeDate(
  contract: { renewalDate: string | null; endDate: string | null },
  today: string,
): string | null {
  if (!isServiceContractActive(contract, today)) return null;
  return contract.renewalDate ?? contract.endDate;
}

/** R-USR-47: hay aviso si la fecha esta entre hoy y hoy mas la antelacion, ambos incluidos. */
export function hasNotice(noticeDate: string | null, today: string, days: number): boolean {
  if (noticeDate === null) return false;
  return noticeDate >= today && noticeDate <= addDays(today, days);
}

/** R-USR-34, R-INM-25, R-ALQ-22, R-SRV-22: un inmueble archivado no genera avisos. */
export function generatesNotices(property: { archivedAt: Date | null }): boolean {
  return property.archivedAt === null;
}

type NoticeBase = { id: string; label: string; propertyId: string; propertyAlias: string; archivedAt: Date | null };
export type NoticeSource =
  | (NoticeBase & { kind: "lease"; startDate: string; endDate: string; terminationDate: string | null })
  | (NoticeBase & { kind: "service"; renewalDate: string | null; endDate: string | null });
export type Notice = {
  kind: "lease" | "service";
  id: string;
  label: string;
  propertyId: string;
  propertyAlias: string;
  date: string;
  days: number;
};

/**
 * R-USR-47: avisos de contratos vigentes con fecha de aviso entre hoy y hoy mas la antelacion.
 * R-USR-34: sin avisos de inmuebles archivados. Ordenados por fecha de aviso.
 */
export function collectNotices(sources: readonly NoticeSource[], today: string, days: number): Notice[] {
  const notices: Notice[] = [];
  for (const source of sources) {
    if (!generatesNotices(source)) continue;
    const date = source.kind === "lease" ? leaseNoticeDate(source, today) : serviceNoticeDate(source, today);
    if (date === null || !hasNotice(date, today, days)) continue;
    notices.push({ kind: source.kind, id: source.id, label: source.label, propertyId: source.propertyId, propertyAlias: source.propertyAlias, date, days: daysUntil(date, today) });
  }
  return notices.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
}
