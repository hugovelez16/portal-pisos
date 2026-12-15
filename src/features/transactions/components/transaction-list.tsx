import { Copy, Eye } from "lucide-react";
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
    <p className="mt-1 text-sm text-muted-foreground">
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

export function TransactionList({ rows, showProperty = true }: { rows: TransactionRow[]; showProperty?: boolean }) {
  return (
    <ul className="grid gap-2">
      {rows.map((row) => (
        <li key={row.id} className="flex items-center justify-between gap-3 rounded-xl border bg-card p-3 text-card-foreground">
          <div className="min-w-0">
            <p className="font-medium">
              <span data-sensitive>{row.categoryName}</span>
              <span className="ml-2 text-xs font-normal text-muted-foreground">{row.leaseId ? "Cobro de alquiler" : KIND_LABELS[row.kind as "income" | "expense"]}</span>
            </p>
            <p className="text-sm text-muted-foreground">
              <span data-sensitive>{formatDate(row.date)}</span>
              {showProperty ? <span data-sensitive>{` · ${row.propertyAlias}`}</span> : null}
            </p>
            {row.notes ? <p data-sensitive className="mt-1 truncate text-sm text-muted-foreground">{row.notes}</p> : null}
            {row.passThrough ? <PassThroughMark row={row} passThrough={row.passThrough} /> : null}
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <p data-sensitive className={cn("mr-2 font-semibold tabular-nums", row.kind === "income" ? "text-primary" : "")}>
              {row.kind === "income" ? "+" : "-"}
              {formatCents(row.amountCents)}
            </p>
            <DocumentLink links={row.links} label="justificante" />
            {row.propertyArchived ? <span className="text-xs text-muted-foreground">Solo lectura</span> : null}
            <Link href={`/movimientos/${row.id}`} aria-label={`Ver ${row.categoryName} ${formatDate(row.date)}`} className="rounded-md p-2 hover:bg-accent">
              <Eye className="size-4" />
            </Link>
            {row.propertyArchived ? null : (
              <Link href={row.leaseId ? `/inmuebles/${row.propertyId}/alquiler/${row.leaseId}/cobro/nuevo?duplicar=${row.id}` : `/movimientos/nuevo?duplicar=${row.id}`} aria-label={`Duplicar ${row.categoryName} ${formatDate(row.date)}`} className="rounded-md p-2 hover:bg-accent">
                <Copy className="size-4" />
              </Link>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
