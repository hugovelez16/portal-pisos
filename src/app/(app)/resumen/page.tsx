import Link from "next/link";
import { z } from "zod";
import {
  expensesByCategory,
  monthName,
  parsePeriod,
  periodValue,
  periodLabel,
  summarize,
  summarizeByMonth,
  summarizeByProperty,
  type Period,
} from "@/domain/summary";
import { Select } from "@/components/ui/select";
import { formatCents } from "@/domain/transaction";
import { NetText } from "@/features/summary/components/net-text";
import { PeriodNav, summaryHref } from "@/features/summary/components/period-nav";
import { PropertyTable } from "@/features/summary/components/property-table";
import { TotalsCards } from "@/features/summary/components/totals-cards";
import { listSummaryProperties, listSummaryTransactions } from "@/features/summary/queries";
import { TransactionList } from "@/features/transactions/components/transaction-list";
import { todayInSpain } from "@/features/transactions/options";
import { listTransactions } from "@/features/transactions/queries";

export const dynamic = "force-dynamic";

function lastDay(period: Extract<Period, { kind: "month" }>): string {
  const day = new Date(Date.UTC(period.year, period.month, 0)).getUTCDate();
  return `${period.year}-${String(period.month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export default async function SummaryPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const raw = await searchParams;
  const today = todayInSpain();
  const period = parsePeriod(raw.periodo, raw.fecha, { kind: "year", year: Number(today.slice(0, 4)) });
  const [transactions, properties] = await Promise.all([listSummaryTransactions(period.year), listSummaryProperties()]);

  // R-MOV-03: un inmueble que no es del usuario no esta en `properties`; se trata como inexistente.
  const requested = z.uuid().safeParse(raw.inmueble).success ? raw.inmueble : undefined;
  const selected = properties.find((p) => p.id === requested) ?? null;

  const title = selected ? selected.alias : "Comparativa entre inmuebles";

  return (
    <main className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-semibold">Resumen</h1>
        <Link href="/movimientos" className="text-sm text-primary underline-offset-4 hover:underline">
          Ver movimientos
        </Link>
      </div>

      {properties.length === 0 ? (
        <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">
          Aún no hay nada que resumir. <Link className="underline" href="/inmuebles/nuevo">Añade tu primer inmueble</Link> y apunta sus movimientos.
        </p>
      ) : (
        <>
          <div data-tour="resumen-filtros" className="flex flex-wrap items-end gap-4">
            <form method="get" aria-label="Inmueble" className="grid w-full gap-1 sm:w-auto">
              <input type="hidden" name="periodo" value={period.kind === "year" ? "anio" : "mes"} />
              <input type="hidden" name="fecha" value={periodValue(period)} />
              <label htmlFor="resumen-inmueble" className="text-sm font-medium">Inmueble</label>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <div className="w-full sm:w-56">
                  <Select
                    id="resumen-inmueble"
                    name="inmueble"
                    defaultValue={selected?.id ?? ""}
                    options={[
                      { value: "", label: "Comparar todos" },
                      ...properties.map((p) => ({ value: p.id, label: `${p.alias}${p.archivedAt ? " (archivado)" : ""}` })),
                    ]}
                  />
                </div>
                <button type="submit" className="h-10 rounded-md border bg-background px-3 text-sm font-medium shadow-xs hover:bg-accent">Ver</button>
              </div>
            </form>
            <PeriodNav period={period} propertyId={selected?.id ?? null} />
          </div>

          <h2 className="text-sm font-medium tracking-wide text-muted-foreground uppercase">
            <span data-sensitive>{title}</span> · {periodLabel(period)}
          </h2>

          {selected ? (
            <PropertyView
              period={period}
              transactions={transactions.filter((t) => t.propertyId === selected.id)}
              propertyId={selected.id}
            />
          ) : (
            <Comparison period={period} transactions={transactions} properties={properties} />
          )}
          <p className="text-xs text-muted-foreground">
            Importes en euros. Cada movimiento cuenta en el periodo de su fecha. Los inmuebles archivados siguen contando.
          </p>
        </>
      )}
    </main>
  );
}

function Comparison({
  period,
  transactions,
  properties,
}: {
  period: Period;
  transactions: Awaited<ReturnType<typeof listSummaryTransactions>>;
  properties: Awaited<ReturnType<typeof listSummaryProperties>>;
}) {
  const { rows, total } = summarizeByProperty(transactions, properties, period);
  return (
    <>
      <TotalsCards totals={total} title="Totales de todos los inmuebles" />
      <PropertyTable rows={rows} total={total} hrefFor={(id) => summaryHref(period, id)} />
    </>
  );
}

async function PropertyView({
  period,
  transactions,
  propertyId,
}: {
  period: Period;
  transactions: Awaited<ReturnType<typeof listSummaryTransactions>>;
  propertyId: string;
}) {
  const totals = summarize(transactions, period);
  const categories = expensesByCategory(transactions, period);
  const maxCents = categories[0]?.cents ?? 0;
  const empty = totals.incomeCents === 0 && totals.expenseCents === 0;
  const monthRows =
    period.kind === "year" ? summarizeByMonth(transactions, period.year) : null;
  const list =
    period.kind === "month"
      ? await listTransactions({ inmueble: propertyId, desde: `${period.year}-${String(period.month).padStart(2, "0")}-01`, hasta: lastDay(period) })
      : [];

  return (
    <>
      <TotalsCards totals={totals} />
      {empty ? (
        <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">
          Nada apuntado en {periodLabel(period)}. Ingresos, gastos y neto salen a 0,00 €.
        </p>
      ) : null}

      {monthRows ? (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead className="border-b text-left text-muted-foreground">
              <tr>
                <th className="px-4 py-2 font-medium">Mes</th>
                <th className="px-4 py-2 text-right font-medium">Ingresos</th>
                <th className="px-4 py-2 text-right font-medium">Gastos</th>
                <th className="px-4 py-2 text-right font-medium">Neto</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {monthRows.map((row) => (
                <tr key={row.month}>
                  <td className="px-4 py-2">
                    <Link
                      href={summaryHref({ kind: "month", year: period.year, month: row.month }, propertyId)}
                      className="text-primary underline-offset-4 hover:underline"
                    >
                      {monthName(row.month)}
                    </Link>
                  </td>
                  <td data-sensitive className="px-4 py-2 text-right tabular-nums">{formatCents(row.incomeCents)}</td>
                  <td data-sensitive className="px-4 py-2 text-right tabular-nums">{formatCents(row.expenseCents)}</td>
                  <td className="px-4 py-2 text-right font-medium"><NetText cents={row.netCents} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : list.length > 0 ? (
        <TransactionList rows={list} showProperty={false} />
      ) : null}

      {categories.length > 0 ? (
        <section aria-label="Gastos por categoría" className="rounded-xl border bg-card p-4">
          <h3 className="font-medium">Gastos por categoría</h3>
          <ul className="mt-3 grid gap-3 text-sm">
            {categories.map((c) => (
              <li key={c.categoryId}>
                <div className="flex justify-between gap-3">
                  <span data-sensitive>{c.categoryName}</span>
                  <span data-sensitive className="font-medium tabular-nums">{formatCents(c.cents)}</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-muted">
                  <div className="h-2 rounded-full bg-primary" style={{ width: `${Math.max(2, Math.round((c.cents / maxCents) * 100))}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
