import { Copy } from "lucide-react";
import Link from "next/link";
import { DocumentLink } from "@/components/ui/document-link";
import { formatCents } from "@/domain/transaction";
import { KIND_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import type { PassThroughSummary } from "@/domain/pass-through";
import type { TransactionRow } from "../queries";

function formatDate(value: string): string {
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}

/** R-MOV-46: repercutido frente al importe del gasto, con enlace al cobro o a cada cobro si son varios. */
function PassThroughMark({ row, passThrough }: { row: TransactionRow; passThrough: PassThroughSummary }) {
  const { collectionIds } = passThrough;
  return (
    <p className="relative z-10 mt-1 text-xs text-muted-foreground">
      <span data-sensitive>
        Repercutido {formatCents(passThrough.amountCents)} de {formatCents(row.amountCents)}
      </span>
      {" · "}
      {collectionIds.map((id, index) => (
        <span key={id}>
          {index > 0 ? ", " : null}
          <Link href={`/movimientos/${id}`} className="underline">
            {collectionIds.length === 1 ? "Ver cobro" : `Ver cobro ${index + 1}`}
          </Link>
        </span>
      ))}
    </p>
  );
}

/** Estado de la fila: solo lectura si el inmueble esta archivado, repercutido si algun cobro cita el gasto. */
function statusLabel(row: TransactionRow): string | null {
  if (row.propertyArchived) return "Solo lectura";
  if (row.passThrough) return "Repercutido";
  return null;
}

const CELL = "px-3 py-3 align-top";

/**
 * Tabla de movimientos. La fila entera abre el detalle: el enlace del concepto se estira sobre la fila
 * (`after:absolute after:inset-0`) y los controles propios (justificante, duplicar, cobros) quedan por
 * encima con `relative z-10`, asi no disparan la navegacion. Tab y Enter funcionan sobre ese enlace.
 * En movil se ocultan categoria y estado para que la tabla no desborde.
 */
export function TransactionList({ rows, showProperty = true }: { rows: TransactionRow[]; showProperty?: boolean }) {
  return (
    <div className="rounded-xl border bg-card text-card-foreground">
      <table className="w-full table-fixed text-sm">
        <thead className="border-b text-left text-muted-foreground">
          <tr>
            <th scope="col" className="w-24 px-3 py-2 font-medium">Fecha</th>
            <th scope="col" className="px-3 py-2 font-medium">Concepto</th>
            <th scope="col" className="hidden w-36 px-3 py-2 font-medium sm:table-cell">Categoría</th>
            <th scope="col" className="w-28 px-3 py-2 text-right font-medium">Importe</th>
            <th scope="col" className="hidden w-28 px-3 py-2 font-medium md:table-cell">Estado</th>
            <th scope="col" className="w-24 px-3 py-2"><span className="sr-only">Acciones</span></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const date = formatDate(row.date);
            const status = statusLabel(row);
            const concept = row.notes || (row.leaseId ? "Cobro de alquiler" : KIND_LABELS[row.kind as "income" | "expense"]);
            return (
              <tr key={row.id} className="relative border-b last:border-b-0 hover:bg-accent/50 focus-within:bg-accent/50">
                <td className={cn(CELL, "whitespace-nowrap")}>
                  <span data-sensitive>{date}</span>
                </td>
                <td className={cn(CELL, "break-words")}>
                  <Link
                    href={`/movimientos/${row.id}`}
                    aria-label={`Ver ${row.categoryName} ${date}`}
                    className="font-medium after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
                  >
                    <span data-sensitive>{concept}</span>
                  </Link>
                  {showProperty ? <p data-sensitive className="text-xs text-muted-foreground">{row.propertyAlias}</p> : null}
                  <p data-sensitive className="text-xs text-muted-foreground sm:hidden">{row.categoryName}</p>
                  {row.passThrough ? <PassThroughMark row={row} passThrough={row.passThrough} /> : null}
                </td>
                <td className={cn(CELL, "hidden break-words sm:table-cell")}>
                  <span data-sensitive>{row.categoryName}</span>
                </td>
                <td className={cn(CELL, "text-right whitespace-nowrap")}>
                  <span data-sensitive className={cn("font-semibold tabular-nums", row.kind === "income" ? "text-primary" : "")}>
                    {row.kind === "income" ? "+" : "-"}
                    {formatCents(row.amountCents)}
                  </span>
                </td>
                <td className={cn(CELL, "hidden text-muted-foreground md:table-cell")}>{status ?? "-"}</td>
                <td className={cn(CELL, "py-1.5 text-right whitespace-nowrap")}>
                  <span className="relative z-10 inline-flex items-center gap-1">
                    <DocumentLink links={row.links} label="justificante" />
                    {row.propertyArchived ? null : (
                      <Link href={row.leaseId ? `/inmuebles/${row.propertyId}/alquiler/${row.leaseId}/cobro/nuevo?duplicar=${row.id}` : `/movimientos/nuevo?duplicar=${row.id}`} aria-label={`Duplicar ${row.categoryName} ${date}`} className="rounded-md p-2 hover:bg-accent">
                        <Copy className="size-4" />
                      </Link>
                    )}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
