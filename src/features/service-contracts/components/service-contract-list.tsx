"use client";

import { Eye, Repeat, Trash2, CircleOff } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { DocumentLink } from "@/components/ui/document-link";
import { formatCents } from "@/domain/transaction";
import { isServiceContractActive } from "@/domain/service-contract";
import { HOLDER_LABELS, PERIODICITY_LABELS, SERVICE_TYPE_LABELS } from "@/lib/labels";
import { deleteServiceContractAction, terminateServiceContractAction, type ServiceContractFormState } from "../actions";
import type { ServiceContractRow } from "../queries";

function formatDate(iso: string): string {
  const [year, month, day] = iso.split("-");
  return `${day}/${month}/${year}`;
}

function RowActions({ row, propertyId }: { row: ServiceContractRow; propertyId: string }) {
  const [endState, end, ending] = useActionState<ServiceContractFormState>(terminateServiceContractAction.bind(null, row.id), null);
  const [delState, remove, deleting] = useActionState<ServiceContractFormState>(deleteServiceContractAction.bind(null, row.id), null);
  const label = `${SERVICE_TYPE_LABELS[row.serviceType as keyof typeof SERVICE_TYPE_LABELS] ?? row.serviceType} de ${row.provider}`;
  const message = endState?.message ?? delState?.message;
  return (
    <div className="mt-3 grid gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href={`/inmuebles/${propertyId}/servicios/${row.id}`}
          aria-label={`Ver ${label}`}
          className="inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          <Eye className="size-3.5" /> Ver
        </Link>
        {/* R-REC-27: con importe de referencia y periodicidad, prellena una plantilla. */}
        {row.referenceAmountCents !== null && row.periodicity !== null ? (
          <Link
            href={`/movimientos/recurrentes/nueva?contrato=${row.id}`}
            aria-label={`Hacer recurrente ${label}`}
            className="inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            <Repeat className="size-3.5" /> Hacer recurrente
          </Link>
        ) : null}
        {row.endDate === null ? (
          <form
            action={end}
            onSubmit={(event) => {
              if (!window.confirm(`¿Dar de baja ${label} con fecha de hoy?`)) event.preventDefault();
            }}
          >
            <Button type="submit" variant="outline" size="sm" disabled={ending} aria-label={`Dar de baja ${label}`}>
              <CircleOff /> Dar de baja
            </Button>
          </form>
        ) : null}
        <form
          action={remove}
          onSubmit={(event) => {
            if (!window.confirm(`¿Borrar ${label}? No se puede deshacer.`)) event.preventDefault();
          }}
        >
          <Button type="submit" variant="outline" size="sm" disabled={deleting} aria-label={`Borrar ${label}`}>
            <Trash2 /> Borrar
          </Button>
        </form>
      </div>
      {message ? (
        <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {message}
        </p>
      ) : null}
    </div>
  );
}

export function ServiceContractList({
  rows,
  propertyId,
  today,
  editable,
}: {
  rows: ServiceContractRow[];
  propertyId: string;
  today: string;
  editable: boolean;
}) {
  return (
    <ul className="grid gap-3">
      {rows.map((row) => {
        const active = isServiceContractActive(row, today);
        const holder =
          row.holder === "tenant" ? `${HOLDER_LABELS.tenant}: ${row.tenantName ?? "-"}` : row.holder === "other" ? `${HOLDER_LABELS.other}: ${row.holderName}` : HOLDER_LABELS.owner;
        return (
          <li key={row.id} className="rounded-xl border bg-card p-4 text-card-foreground">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-display text-lg font-semibold">
                  {SERVICE_TYPE_LABELS[row.serviceType as keyof typeof SERVICE_TYPE_LABELS] ?? row.serviceType} · <span data-sensitive>{row.provider}</span>
                </p>
                <p data-sensitive className="text-sm text-muted-foreground">
                  {row.startDate ? `Alta ${formatDate(row.startDate)}` : "Sin fecha de alta"}
                  {row.endDate ? ` · baja ${formatDate(row.endDate)}` : ""}
                </p>
              </div>
              <span className="inline-flex rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
                {active ? "Vigente" : "De baja"}
              </span>
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <div>
                <dt className="text-muted-foreground">Titular</dt>
                <dd data-sensitive className="font-medium break-words">{holder}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Contrato o póliza</dt>
                <dd data-sensitive className="font-medium break-words">{row.contractNumber ?? "-"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Importe de referencia</dt>
                <dd data-sensitive className="font-medium">
                  {row.referenceAmountCents === null ? "-" : formatCents(row.referenceAmountCents)}
                  {row.periodicity ? ` · ${PERIODICITY_LABELS[row.periodicity as keyof typeof PERIODICITY_LABELS]}` : ""}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Contacto</dt>
                <dd data-sensitive className="font-medium break-words">{row.contactName ?? "-"}</dd>
              </div>
              {row.renewalDate ? (
                <div>
                  <dt className="text-muted-foreground">Renovación</dt>
                  <dd className="font-medium">{formatDate(row.renewalDate)}</dd>
                </div>
              ) : null}
              {row.documentUrl ? (
                <div>
                  <dt className="text-muted-foreground">Documento</dt>
                  <dd>
                    <DocumentLink href={row.documentUrl} label="documento del contrato" className="-m-2" />
                  </dd>
                </div>
              ) : null}
            </dl>
            {editable ? (
              <RowActions row={row} propertyId={propertyId} />
            ) : (
              <Link
                href={`/inmuebles/${propertyId}/servicios/${row.id}`}
                aria-label={`Ver ${SERVICE_TYPE_LABELS[row.serviceType as keyof typeof SERVICE_TYPE_LABELS] ?? row.serviceType} de ${row.provider}`}
                className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
              >
                <Eye className="size-3.5" /> Ver
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}
