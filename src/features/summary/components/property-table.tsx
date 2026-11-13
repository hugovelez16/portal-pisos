import Link from "next/link";
import type { PropertySummaryRow, Totals } from "@/domain/summary";
import { formatCents } from "@/domain/transaction";
import { NetText } from "./net-text";

/** Comparativa entre inmuebles (R-MOV-31: los archivados siguen contando). */
export function PropertyTable({
  rows,
  total,
  hrefFor,
}: {
  rows: PropertySummaryRow[];
  total: Totals;
  hrefFor: (propertyId: string) => string;
}) {
  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <table className="w-full text-sm">
        <thead className="border-b text-left text-muted-foreground">
          <tr>
            <th className="px-4 py-2 font-medium">Inmueble</th>
            <th className="px-4 py-2 text-right font-medium">Ingresos</th>
            <th className="px-4 py-2 text-right font-medium">Gastos</th>
            <th className="px-4 py-2 text-right font-medium">Neto</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map((row) => (
            <tr key={row.propertyId}>
              <td className="px-4 py-3">
                <Link href={hrefFor(row.propertyId)} className="font-medium text-primary underline-offset-4 hover:underline">
                  <span data-sensitive>{row.alias}</span>
                </Link>
                {row.archived ? (
                  <span className="ml-2 inline-flex rounded-full bg-secondary px-2 py-0.5 text-xs font-semibold text-secondary-foreground">Archivado</span>
                ) : null}
              </td>
              <td data-sensitive className="px-4 py-3 text-right tabular-nums">{formatCents(row.incomeCents)}</td>
              <td data-sensitive className="px-4 py-3 text-right tabular-nums">{formatCents(row.expenseCents)}</td>
              <td className="px-4 py-3 text-right font-medium"><NetText cents={row.netCents} /></td>
            </tr>
          ))}
        </tbody>
        <tfoot className="border-t">
          <tr>
            <th className="px-4 py-2 text-left font-medium">Total</th>
            <td data-sensitive className="px-4 py-2 text-right font-medium tabular-nums">{formatCents(total.incomeCents)}</td>
            <td data-sensitive className="px-4 py-2 text-right font-medium tabular-nums">{formatCents(total.expenseCents)}</td>
            <td className="px-4 py-2 text-right font-semibold"><NetText cents={total.netCents} /></td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
