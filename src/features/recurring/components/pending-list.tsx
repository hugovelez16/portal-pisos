"use client";

import { CalendarClock, Check, SkipForward } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import type { Pending } from "@/domain/recurring";
import { formatCents } from "@/domain/transaction";
import { skipOccurrenceAction, type TemplateActionState } from "../actions";

function formatDate(iso: string): string {
  const [year, month, day] = iso.split("-");
  return `${day}/${month}/${year}`;
}

/** R-REC-21, R-REC-24: el formulario de alta prellenado; la plantilla de alquiler abre el cobro. */
function confirmHref(pending: Pending): string {
  const query = `recurrente=${pending.templateId}&fecha=${pending.date}`;
  return pending.leaseId
    ? `/inmuebles/${pending.propertyId}/alquiler/${pending.leaseId}/cobro/nuevo?${query}`
    : `/movimientos/nuevo?${query}`;
}

function PendingActions({ pending }: { pending: Pending }) {
  const [state, skip, skipping] = useActionState<TemplateActionState>(
    skipOccurrenceAction.bind(null, pending.templateId, pending.date),
    null,
  );
  return (
    <div className="grid justify-items-end gap-2">
      <div className="flex flex-wrap justify-end gap-2">
        <Button asChild size="sm">
          <Link href={confirmHref(pending)} aria-label={`Confirmar ${pending.label} del ${formatDate(pending.date)}`}>
            <Check /> Confirmar
          </Link>
        </Button>
        <form action={skip}>
          <Button
            type="submit"
            variant="outline"
            size="sm"
            disabled={skipping}
            aria-label={`Omitir ${pending.label} del ${formatDate(pending.date)}`}
          >
            <SkipForward /> Omitir
          </Button>
        </form>
      </div>
      {state?.message ? (
        <p role="alert" className="rounded-md bg-destructive/10 p-2 text-sm text-destructive">
          {state.message}
        </p>
      ) : null}
    </div>
  );
}

/**
 * R-REC-18: una fila por periodo pendiente, por fecha. Solo la mas antigua de cada plantilla tiene
 * Confirmar y Omitir. R-REC-19: nada se apunta sin pulsar Confirmar y guardar.
 */
export function PendingList({ pending }: { pending: Pending[] }) {
  if (pending.length === 0) return null;
  return (
    <section aria-label="Pendientes" className="rounded-xl border border-border bg-card text-card-foreground">
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
        <h2 className="flex items-center gap-2 font-semibold">
          <CalendarClock className="size-4" aria-hidden="true" /> Pendientes
        </h2>
        <span className="inline-flex items-center rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
          {pending.length}
        </span>
      </div>
      <ul className="divide-y divide-border">
        {pending.map((item) => (
          <li key={`${item.templateId}-${item.date}`} className="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
              <p data-sensitive className="text-sm font-medium">{item.label}</p>
              <p className="text-sm text-muted-foreground">
                <span data-sensitive>{item.propertyAlias}</span> · {formatDate(item.date)} ·{" "}
                <span data-sensitive>{formatCents(item.amountCents)}</span>
              </p>
            </div>
            {item.actionable ? (
              <PendingActions pending={item} />
            ) : (
              <span className="text-xs text-muted-foreground">Después de la anterior</span>
            )}
          </li>
        ))}
      </ul>
      <p className="border-t border-border px-4 py-3 text-xs text-muted-foreground">
        Nada se apunta solo. Gestiona las plantillas en{" "}
        <Link href="/movimientos/recurrentes" className="text-primary underline-offset-4 hover:underline">
          Recurrentes
        </Link>
        .
      </p>
    </section>
  );
}
