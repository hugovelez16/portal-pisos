"use client";

import { Trash2 } from "lucide-react";
import { useActionState, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { KIND_LABELS } from "@/lib/labels";
import {
  createCategoryAction,
  removeCategoryAction,
  renameCategoryAction,
  type CategoryState,
} from "../actions";

type Row = { id: string; name: string; kind: "income" | "expense"; archived: boolean; transactions: number };

function Err({ message }: { message?: string }) {
  return message ? <p className="text-sm text-destructive">{message}</p> : null;
}

export function CreateCategoryForm() {
  const ref = useRef<HTMLFormElement>(null);
  // El desplegable guarda su valor en estado: remontarlo lo devuelve al valor inicial tras crear.
  const [resetKey, setResetKey] = useState(0);
  const [state, action, pending] = useActionState<CategoryState, FormData>(async (prev, formData) => {
    const result = await createCategoryAction(prev, formData);
    if (result?.ok) {
      ref.current?.reset();
      setResetKey((k) => k + 1);
    }
    return result;
  }, null);
  const errors = state?.fieldErrors ?? {};
  return (
    <form ref={ref} action={action} noValidate className="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-[1fr_auto_auto] sm:items-end">
      <div className="grid content-start gap-1.5">
        <Label htmlFor="cat-name">Nombre</Label>
        <Input id="cat-name" name="name" placeholder="Jardinería" aria-invalid={errors.name ? true : undefined} />
        <Err message={errors.name} />
      </div>
      <div className="grid content-start gap-1.5">
        <Label htmlFor="cat-kind">Tipo</Label>
        <Select
          key={resetKey}
          id="cat-kind"
          name="kind"
          defaultValue="expense"
          options={[
            { value: "expense", label: KIND_LABELS.expense },
            { value: "income", label: KIND_LABELS.income },
          ]}
          aria-invalid={errors.kind ? true : undefined}
        />
        <Err message={errors.kind} />
      </div>
      <Button type="submit" disabled={pending}>Añadir categoría</Button>
    </form>
  );
}

function CategoryRow({ row }: { row: Row }) {
  const [renameState, rename, renaming] = useActionState<CategoryState, FormData>(renameCategoryAction.bind(null, row.id), null);
  const [removeState, remove, removing] = useActionState<CategoryState>(removeCategoryAction.bind(null, row.id), null);
  const message = renameState?.fieldErrors?.name ?? renameState?.message ?? removeState?.message;

  return (
    <li className="grid gap-2 rounded-xl border bg-card p-3">
      <div className="flex flex-wrap items-center gap-2">
        {row.archived ? (
          <p className="font-medium">
            <span data-sensitive>{row.name}</span> <span className="text-xs font-normal text-muted-foreground">(archivada)</span>
          </p>
        ) : (
          <form action={rename} className="flex flex-1 items-center gap-2" noValidate>
            <Input name="name" defaultValue={row.name} aria-label={`Nombre de ${row.name}`} className="max-w-xs" />
            <Button type="submit" variant="outline" size="sm" disabled={renaming}>Renombrar</Button>
          </form>
        )}
        <span className="text-xs text-muted-foreground">
          {KIND_LABELS[row.kind]} · {row.transactions} {row.transactions === 1 ? "movimiento" : "movimientos"}
        </span>
        {row.archived ? null : (
          <form
            action={remove}
            onSubmit={(event) => {
              const text =
                row.transactions > 0
                  ? `¿Archivar ${row.name}? Deja de ofrecerse para movimientos nuevos y los existentes la conservan.`
                  : `¿Borrar ${row.name}?`;
              if (!window.confirm(text)) event.preventDefault();
            }}
          >
            <Button type="submit" variant="outline" size="sm" disabled={removing} aria-label={`${row.transactions > 0 ? "Archivar" : "Borrar"} ${row.name}`}>
              <Trash2 /> {row.transactions > 0 ? "Archivar" : "Borrar"}
            </Button>
          </form>
        )}
      </div>
      {message ? <p role="alert" className="text-sm text-destructive">{message}</p> : null}
    </li>
  );
}

export function CategoryList({ rows }: { rows: Row[] }) {
  if (rows.length === 0) {
    return <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">Aún no tienes categorías propias.</p>;
  }
  return (
    <ul className="grid gap-2">
      {rows.map((row) => (
        <CategoryRow key={row.id} row={row} />
      ))}
    </ul>
  );
}
