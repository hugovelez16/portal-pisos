"use client";

import { startTransition, useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MODULE_STATUSES, MODULE_STATUS_LABELS } from "@/domain/module";
import { inviteToBetaAction, revokeBetaAction, updateModuleAction, type ModuleAdminState } from "../modules-actions";
import type { AdminModuleRow } from "../modules-queries";

function Message({ state }: { state: ModuleAdminState }) {
  if (!state?.message) return null;
  return (
    <p role="alert" className="rounded-md bg-destructive/10 p-2 text-xs text-destructive">
      {state.message}
    </p>
  );
}

/**
 * R-MOD-23: con `<form action>` React 19 reinicia el formulario al acabar la accion y el desplegable volvia al
 * valor del primer render. Se envia con `onSubmit` (sin reinicio): si la validacion falla se conserva lo escrito,
 * y la `key` (valores guardados) remonta el formulario con los valores nuevos cuando la fila cambia.
 */
function EditForm({ row }: { row: AdminModuleRow }) {
  const key = JSON.stringify([row.status, row.name, row.description, row.sortOrder]);
  return <EditFields key={key} row={row} />;
}

function EditFields({ row }: { row: AdminModuleRow }) {
  const [state, action, pending] = useActionState<ModuleAdminState, FormData>(updateModuleAction.bind(null, row.code), null);
  const id = (field: string) => `${field}-${row.code}`;
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => action(data));
      }}
      className="grid gap-3 sm:grid-cols-2"
    >
      <div className="flex flex-col gap-1">
        <Label htmlFor={id("name")}>Nombre</Label>
        <Input id={id("name")} name="name" defaultValue={row.name} required maxLength={80} />
      </div>
      <div className="flex flex-col gap-1">
        <Label htmlFor={id("status")}>Estado</Label>
        <select
          id={id("status")}
          name="status"
          defaultValue={row.status}
          className="h-9 rounded-md border border-input bg-background px-2 text-sm"
        >
          {MODULE_STATUSES.map((status) => (
            <option key={status} value={status}>
              {MODULE_STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1 sm:col-span-2">
        <Label htmlFor={id("description")}>Descripción</Label>
        <Input id={id("description")} name="description" defaultValue={row.description} required maxLength={300} />
      </div>
      <div className="flex flex-col gap-1">
        <Label htmlFor={id("sortOrder")}>Orden</Label>
        <Input id={id("sortOrder")} name="sortOrder" type="number" step={1} defaultValue={row.sortOrder} required />
      </div>
      <div className="flex items-end">
        <Button type="submit" size="sm" disabled={pending}>
          Guardar
          <span className="sr-only"> {row.name}</span>
        </Button>
      </div>
      <div className="sm:col-span-2">
        <Message state={state} />
      </div>
    </form>
  );
}

function RevokeButton({ code, account }: { code: string; account: AdminModuleRow["invited"][number] }) {
  const [state, action, pending] = useActionState<ModuleAdminState>(() => revokeBetaAction(code, account.id), null);
  return (
    <form action={action} className="flex items-center gap-2">
      <Button type="submit" variant="outline" size="sm" disabled={pending}>
        Quitar
        <span className="sr-only"> a {account.email}</span>
      </Button>
      <Message state={state} />
    </form>
  );
}

function BetaInvites({ row }: { row: AdminModuleRow }) {
  const [state, action, pending] = useActionState<ModuleAdminState, FormData>(inviteToBetaAction.bind(null, row.code), null);
  return (
    <div className="flex flex-col gap-2 border-t border-border pt-3">
      <h4 className="text-sm font-medium">Cuentas invitadas a la beta</h4>
      {row.invited.length === 0 ? (
        <p className="text-sm text-muted-foreground">Ninguna.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {row.invited.map((account) => (
            <li key={account.id} data-invited={account.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span>
                {account.email} <span className="text-muted-foreground">({account.enabled ? "activado" : "sin activar"})</span>
              </span>
              <RevokeButton code={row.code} account={account} />
            </li>
          ))}
        </ul>
      )}
      <form action={action} className="flex flex-wrap items-end gap-2">
        <div className="flex flex-col gap-1">
          <Label htmlFor={`invite-${row.code}`}>Invitar por correo</Label>
          <Input id={`invite-${row.code}`} name="email" type="email" required />
        </div>
        <Button type="submit" size="sm" disabled={pending}>
          Invitar
          <span className="sr-only"> a {row.name}</span>
        </Button>
      </form>
      <Message state={state} />
    </div>
  );
}

/** R-MOD-23, R-MOD-24: edita el catalogo, cuenta quien lo tiene activo e invita o quita cuentas en los `beta`. */
export function ModulesPanel({ rows }: { rows: AdminModuleRow[] }) {
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">No hay módulos en el catálogo.</p>;
  return (
    <ul className="flex flex-col gap-4">
      {rows.map((row) => (
        <li key={row.code} data-module-admin={row.code} className="flex flex-col gap-3 rounded-xl border bg-card p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-semibold">
              {row.name} <span className="font-mono text-xs font-normal text-muted-foreground">{row.code}</span>
            </h3>
            <p className="text-sm text-muted-foreground">Cuentas con el módulo activo: {row.enabledCount}</p>
          </div>
          {row.hasCode ? null : (
            <p className="text-xs text-muted-foreground">Sin código en el registro: no se muestra a los usuarios.</p>
          )}
          <EditForm row={row} />
          {row.status === "beta" ? <BetaInvites row={row} /> : null}
        </li>
      ))}
    </ul>
  );
}
