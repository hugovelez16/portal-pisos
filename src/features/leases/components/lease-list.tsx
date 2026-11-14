import { Eye, Receipt, Repeat } from "lucide-react";
import Link from "next/link";
import { DocumentLink } from "@/components/ui/document-link";
import { effectiveEndDate, isLeaseActive } from "@/domain/lease";
import { formatCents } from "@/domain/transaction";
import { SERVICE_TYPE_LABELS } from "@/lib/labels";
import type { LeaseRow } from "../queries";

function formatDate(iso: string): string {
  const [year, month, day] = iso.split("-");
  return `${day}/${month}/${year}`;
}

function status(row: LeaseRow, today: string): string {
  if (isLeaseActive(row, today)) return "Vigente";
  return effectiveEndDate(row) < today ? "Finalizado" : "Futuro";
}

export function LeaseList({ rows, propertyId, today, editable }: { rows: LeaseRow[]; propertyId: string; today: string; editable: boolean }) {
  return (
    <ul className="grid gap-3">
      {rows.map((row) => (
        <li key={row.id} className="rounded-xl border bg-card p-4 text-card-foreground">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p data-sensitive className="font-display text-lg font-semibold">{row.tenantNames.join(", ")}</p>
              <p data-sensitive className="text-sm text-muted-foreground">
                {formatDate(row.startDate)} - {formatDate(row.endDate)}
                {row.terminationDate ? ` · rescindido el ${formatDate(row.terminationDate)}` : ""}
              </p>
            </div>
            <div className="flex items-center gap-1">
              <DocumentLink href={row.signedContractUrl} label="contrato firmado" />
              <span className="inline-flex rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
                {status(row, today)}
              </span>
            </div>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            <div>
              <dt className="text-muted-foreground">Renta mensual</dt>
              <dd data-sensitive className="font-medium">{formatCents(row.baseRentCents)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Fianza</dt>
              <dd data-sensitive className="font-medium">{row.depositCents === null ? "-" : formatCents(row.depositCents)}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-muted-foreground">Suministros repercutidos</dt>
              <dd className="font-medium">
                {row.passThroughServiceTypes.length === 0
                  ? "-"
                  : row.passThroughServiceTypes.map((type) => SERVICE_TYPE_LABELS[type as keyof typeof SERVICE_TYPE_LABELS] ?? type).join(", ")}
              </dd>
            </div>
          </dl>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <Link
              href={`/inmuebles/${propertyId}/alquiler/${row.id}`}
              aria-label={`Ver contrato de ${row.tenantName}`}
              className="inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              <Eye className="size-3.5" /> Ver
            </Link>
            {editable ? (
              <>
                <Link
                  href={`/inmuebles/${propertyId}/alquiler/${row.id}/cobro/nuevo`}
                  aria-label={`Registrar cobro de ${row.tenantName}`}
                  className="inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
                >
                  <Receipt className="size-3.5" /> Registrar cobro
                </Link>
                {/* R-REC-28: solo un contrato vigente puede tener plantilla de cobro. */}
                {isLeaseActive(row, today) ? (
                  <Link
                    href={`/movimientos/recurrentes/nueva?alquiler=${row.id}`}
                    aria-label={`Hacer recurrente el cobro de ${row.tenantName}`}
                    className="inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
                  >
                    <Repeat className="size-3.5" /> Hacer recurrente
                  </Link>
                ) : null}
              </>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
