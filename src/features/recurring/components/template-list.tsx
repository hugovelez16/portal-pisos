"use client";

import { Eye, Pause, Play, Trash2 } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { formatCents } from "@/domain/transaction";
import { KIND_LABELS, PERIODICITY_LABELS } from "@/lib/labels";
import { deleteTemplateAction, togglePauseAction, type TemplateActionState } from "../actions";

export type TemplateListItem = {
  id: string;
  label: string;
  propertyAlias: string;
  propertyArchived: boolean;
  kind: "income" | "expense";
  /** `null` en una plantilla de alquiler: usa la renta del contrato (R-REC-12). */
  amountCents: number | null;
  periodicity: string;
  dayOfMonth: number;
  nextDate: string;
  endDate: string | null;
  paused: boolean;
};

function formatDate(iso: string): string {
  const [year, month, day] = iso.split("-");
  return `${day}/${month}/${year}`;
}

function RowActions({ item }: { item: TemplateListItem }) {
  const [pauseState, toggle, toggling] = useActionState<TemplateActionState>(togglePauseAction.bind(null, item.id), null);
  const [delState, remove, deleting] = useActionState<TemplateActionState>(deleteTemplateAction.bind(null, item.id), null);
  const message = pauseState?.message ?? delState?.message;
  return (
    <div className="mt-3 grid gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href={`/movimientos/recurrentes/${item.id}`}
          aria-label={`Ver ${item.label}`}
          className="inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          <Eye className="size-3.5" /> Ver
        </Link>
        <form action={toggle}>
          <Button type="submit" variant="outline" size="sm" disabled={toggling} aria-label={`${item.paused ? "Reanudar" : "Pausar"} ${item.label}`}>
            {item.paused ? <Play /> : <Pause />} {item.paused ? "Reanudar" : "Pausar"}
          </Button>
        </form>
        <form
          action={remove}
          onSubmit={(event) => {
            if (!window.confirm("¿Borrar esta plantilla? Los movimientos ya apuntados no cambian.")) event.preventDefault();
          }}
        >
          <Button type="submit" variant="outline" size="sm" disabled={deleting} aria-label={`Borrar ${item.label}`}>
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

/** R-REC-02: la lista ya viene filtrada por la sesion. R-REC-26: las de un inmueble archivado no se tocan. */
export function TemplateList({ items }: { items: TemplateListItem[] }) {
  return (
    <ul className="grid gap-3">
      {items.map((item) => (
        <li key={item.id} className="rounded-xl border bg-card p-4 text-card-foreground">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p data-sensitive className="font-display text-lg font-semibold">{item.label}</p>
              <p className="text-sm text-muted-foreground">
                <span data-sensitive>{item.propertyAlias}</span> · {KIND_LABELS[item.kind]}
              </p>
            </div>
            <span className="inline-flex rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
              {item.propertyArchived ? "Inmueble archivado" : item.paused ? "Pausada" : "Activa"}
            </span>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            <div>
              <dt className="text-muted-foreground">Importe</dt>
              <dd data-sensitive className="font-medium">
                {item.amountCents === null ? "Renta del contrato" : formatCents(item.amountCents)}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Periodicidad</dt>
              <dd className="font-medium">
                {PERIODICITY_LABELS[item.periodicity as keyof typeof PERIODICITY_LABELS] ?? item.periodicity}, día {item.dayOfMonth}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Próxima fecha</dt>
              <dd className="font-medium">{formatDate(item.nextDate)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Fin</dt>
              <dd className="font-medium">{item.endDate ? formatDate(item.endDate) : "Sin fin"}</dd>
            </div>
          </dl>
          {item.propertyArchived ? (
            <Link
              href={`/movimientos/recurrentes/${item.id}`}
              aria-label={`Ver ${item.label}`}
              className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              <Eye className="size-3.5" /> Ver
            </Link>
          ) : (
            <RowActions item={item} />
          )}
        </li>
      ))}
    </ul>
  );
}
