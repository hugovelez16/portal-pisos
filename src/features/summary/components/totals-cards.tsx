import { formatCents } from "@/domain/transaction";
import type { Totals } from "@/domain/summary";
import { NetText } from "./net-text";

/** Tres tarjetas: ingresos, gastos y neto de un periodo. */
export function TotalsCards({ totals, title }: { totals: Totals; title?: string }) {
  return (
    <section aria-label={title ?? "Totales"} className="grid gap-3 sm:grid-cols-3">
      <div className="rounded-xl border bg-card p-4">
        <p className="text-sm text-muted-foreground">Ingresos</p>
        <p data-sensitive className="mt-1 font-display text-2xl font-semibold whitespace-nowrap tabular-nums">{formatCents(totals.incomeCents)}</p>
      </div>
      <div className="rounded-xl border bg-card p-4">
        <p className="text-sm text-muted-foreground">Gastos</p>
        <p data-sensitive className="mt-1 font-display text-2xl font-semibold whitespace-nowrap tabular-nums">{formatCents(totals.expenseCents)}</p>
      </div>
      <div className="rounded-xl border bg-card p-4">
        <p className="text-sm text-muted-foreground">Neto</p>
        <p data-sensitive className="mt-1 font-display text-2xl font-semibold whitespace-nowrap">
          <NetText cents={totals.netCents} />
        </p>
      </div>
    </section>
  );
}
