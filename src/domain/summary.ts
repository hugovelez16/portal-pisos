/**
 * Resumenes de movimientos (docs/dominio/movimiento.md, R-MOV-29 a R-MOV-31). Funciones puras:
 * sin I/O. Todo se calcula en centimos enteros (R-MOV-08) y solo en EUR (P8).
 */
import { sumCents } from "./transaction";

export type SummaryTransaction = {
  propertyId: string;
  kind: "income" | "expense";
  /** AAAA-MM-DD */
  date: string;
  amountCents: number;
  categoryId?: string;
  categoryName?: string;
};

export type Totals = { incomeCents: number; expenseCents: number; netCents: number };

export type Period = { kind: "month"; year: number; month: number } | { kind: "year"; year: number };

const MONTH_NAMES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

export function monthName(month: number): string {
  return MONTH_NAMES[month - 1] ?? "";
}

/** R-MOV-29: un movimiento cuenta en el periodo (mes o anio) de su fecha. */
export function isInPeriod(date: string, period: Period): boolean {
  if (period.kind === "year") return date.startsWith(`${period.year}-`);
  return date.startsWith(`${period.year}-${String(period.month).padStart(2, "0")}-`);
}

/** Valor de `periodo`/`fecha` de la URL; si no es valido se usa `fallback`. */
export function parsePeriod(kind: string | undefined, value: string | undefined, fallback: Period): Period {
  if (kind === "anio") {
    const match = /^([0-9]{4})$/.exec(value ?? "");
    return match ? { kind: "year", year: Number(match[1]) } : fallback;
  }
  if (kind === "mes") {
    const match = /^([0-9]{4})-([0-9]{2})$/.exec(value ?? "");
    const month = match ? Number(match[2]) : 0;
    return match && month >= 1 && month <= 12 ? { kind: "month", year: Number(match[1]), month } : fallback;
  }
  return fallback;
}

/** Valor de `fecha` de la URL para un periodo: `2026-03` o `2026`. */
export function periodValue(period: Period): string {
  return period.kind === "year" ? String(period.year) : `${period.year}-${String(period.month).padStart(2, "0")}`;
}

export function shiftPeriod(period: Period, delta: number): Period {
  if (period.kind === "year") return { kind: "year", year: period.year + delta };
  const index = period.year * 12 + (period.month - 1) + delta;
  return { kind: "month", year: Math.floor(index / 12), month: (index % 12) + 1 };
}

export function periodLabel(period: Period): string {
  return period.kind === "year" ? String(period.year) : `${monthName(period.month)} ${period.year}`;
}

function totalsOf(transactions: readonly SummaryTransaction[]): Totals {
  const incomeCents = sumCents(transactions.filter((t) => t.kind === "income").map((t) => t.amountCents));
  const expenseCents = sumCents(transactions.filter((t) => t.kind === "expense").map((t) => t.amountCents));
  return { incomeCents, expenseCents, netCents: incomeCents - expenseCents };
}

/**
 * R-MOV-29, R-MOV-30: neto = ingresos menos gastos con fecha dentro del periodo. Los cobros ya
 * son ingresos por su importe completo. R-MOV-31: no se filtra por inmueble archivado.
 */
export function summarize(transactions: readonly SummaryTransaction[], period: Period): Totals {
  return totalsOf(transactions.filter((t) => isInPeriod(t.date, period)));
}

/** R-MOV-29: los 12 meses de un anio. */
export function summarizeByMonth(
  transactions: readonly SummaryTransaction[],
  year: number,
): (Totals & { month: number })[] {
  return Array.from({ length: 12 }, (_, index) => {
    const month = index + 1;
    return { month, ...summarize(transactions, { kind: "month", year, month }) };
  });
}

export type PropertySummaryRow = Totals & { propertyId: string; alias: string; archived: boolean };

/**
 * R-MOV-29, R-MOV-31, R-INM-25: un resumen por inmueble, archivados incluidos, ordenado por neto
 * descendente. El total es la suma de las filas.
 */
export function summarizeByProperty(
  transactions: readonly SummaryTransaction[],
  properties: readonly { id: string; alias: string; archivedAt: Date | null }[],
  period: Period,
): { rows: PropertySummaryRow[]; total: Totals } {
  const inPeriod = transactions.filter((t) => isInPeriod(t.date, period));
  const rows = properties
    .map((p) => ({
      propertyId: p.id,
      alias: p.alias,
      archived: p.archivedAt !== null,
      ...totalsOf(inPeriod.filter((t) => t.propertyId === p.id)),
    }))
    .sort((a, b) => b.netCents - a.netCents);
  const incomeCents = sumCents(rows.map((r) => r.incomeCents));
  const expenseCents = sumCents(rows.map((r) => r.expenseCents));
  return { rows, total: { incomeCents, expenseCents, netCents: incomeCents - expenseCents } };
}

/** R-MOV-29: gastos del periodo por categoria, de mayor a menor. */
export function expensesByCategory(
  transactions: readonly SummaryTransaction[],
  period: Period,
): { categoryId: string; categoryName: string; cents: number }[] {
  const byCategory = new Map<string, { categoryId: string; categoryName: string; cents: number }>();
  for (const t of transactions) {
    if (t.kind !== "expense" || !isInPeriod(t.date, period)) continue;
    const categoryId = t.categoryId ?? "";
    const entry = byCategory.get(categoryId) ?? { categoryId, categoryName: t.categoryName ?? "", cents: 0 };
    entry.cents += t.amountCents;
    byCategory.set(categoryId, entry);
  }
  return [...byCategory.values()].sort((a, b) => b.cents - a.cents);
}
