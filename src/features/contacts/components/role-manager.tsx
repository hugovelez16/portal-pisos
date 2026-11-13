"use client";

import { Archive, Trash2 } from "lucide-react";
import { useActionState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createRoleAction, removeRoleAction, renameRoleAction, type RoleState } from "../actions";

type Row = { id: string; name: string; archived: boolean; contacts: number };

function Err({ message }: { message?: string }) {
  return message ? <p className="text-sm text-destructive">{message}</p> : null;
}

export function CreateRoleForm() {
  const ref = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState<RoleState, FormData>(async (prev, formData) => {
    const result = await createRoleAction(prev, formData);
    if (result?.ok) ref.current?.reset();
    return result;
  }, null);
  return (
    <form ref={ref} action={action} noValidate className="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-[1fr_auto] sm:items-end">
      <div className="grid gap-1.5">
        <Label htmlFor="role-name">Nombre del rol</Label>
        <Input id="role-name" name="name" placeholder="Butanero" aria-invalid={state?.fieldErrors?.name ? true : undefined} />
        <Err message={state?.fieldErrors?.name} />
      </div>
      <Button type="submit" disabled={pending}>
        Añadir rol
      </Button>
    </form>
  );
}

function RoleRow({ row }: { row: Row }) {
  const [renameState, rename, renaming] = useActionState<RoleState, FormData>(renameRoleAction.bind(null, row.id), null);
  const [removeState, remove, removing] = useActionState<RoleState>(removeRoleAction.bind(null, row.id), null);
  const message = renameState?.fieldErrors?.name ?? renameState?.message ?? removeState?.message;
  const verb = row.contacts > 0 ? "Archivar" : "Borrar";

  return (
    <li className="grid gap-2 rounded-xl border bg-card p-3">
      <div className="flex flex-wrap items-center gap-2">
        {row.archived ? (
          <p className="font-medium">
            <span data-sensitive>{row.name}</span> <span className="text-xs font-normal text-muted-foreground">(archivado)</span>
          </p>
        ) : (
          <form action={rename} className="flex flex-1 items-center gap-2" noValidate>
            <Input name="name" defaultValue={row.name} aria-label={`Nombre de ${row.name}`} className="max-w-xs" />
            <Button type="submit" variant="outline" size="sm" disabled={renaming}>
              Renombrar
            </Button>
          </form>
        )}
        <span className="text-xs text-muted-foreground">
          {row.contacts === 0 ? "Sin contactos" : row.contacts === 1 ? "1 contacto" : `${row.contacts} contactos`}
        </span>
        {row.archived ? null : (
          <form
            action={remove}
            onSubmit={(event) => {
              // R-CON-27: con contactos se archiva y ellos lo conservan.
              const text =
                row.contacts > 0
                  ? `¿Archivar ${row.name}? Deja de ofrecerse para contactos nuevos y los que lo tienen lo conservan.`
                  : `¿Borrar ${row.name}?`;
              if (!window.confirm(text)) event.preventDefault();
            }}
          >
            <Button type="submit" variant="outline" size="sm" disabled={removing} aria-label={`${verb} ${row.name}`}>
              {row.contacts > 0 ? <Archive /> : <Trash2 />} {verb}
            </Button>
          </form>
        )}
      </div>
      {message ? (
        <p role="alert" className="text-sm text-destructive">
          {message}
        </p>
      ) : null}
    </li>
  );
}

export function RoleList({ rows }: { rows: Row[] }) {
  if (rows.length === 0) {
    return <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">Aún no tienes roles propios.</p>;
  }
  return (
    <ul className="grid gap-2">
      {rows.map((row) => (
        <RoleRow key={row.id} row={row} />
      ))}
    </ul>
  );
}
