"use client";

import { Link2, Unlink } from "lucide-react";
import { useActionState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { linkContactAction, unlinkContactAction, type LinkState } from "../actions";

const selectClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

/** R-CON-12, R-CON-13: vincula un contacto existente al inmueble. */
export function LinkContactForm({ propertyId, options }: { propertyId: string; options: { id: string; label: string }[] }) {
  const ref = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState<LinkState, FormData>(async (prev, formData) => {
    const result = await linkContactAction(propertyId, prev, formData);
    if (result?.ok) ref.current?.reset();
    return result;
  }, null);

  if (options.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No quedan contactos por vincular. Crea uno en <a href="/contactos/nuevo" className="underline underline-offset-4">Contactos</a>.
      </p>
    );
  }
  return (
    <form ref={ref} action={action} className="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-[1fr_auto] sm:items-end">
      <div className="grid gap-1.5">
        <Label htmlFor="contactId">Vincular un contacto de tu agenda</Label>
        <select id="contactId" name="contactId" defaultValue="" className={selectClass}>
          <option value="" disabled>
            Elige un contacto
          </option>
          {options.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      <Button type="submit" disabled={pending}>
        <Link2 /> Vincular
      </Button>
      {state?.message ? (
        <p role="alert" className="text-sm text-destructive sm:col-span-2">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}

/** R-CON-16: desvincular borra solo el vinculo. */
export function UnlinkContactButton({ propertyId, contactId, name }: { propertyId: string; contactId: string; name: string }) {
  const [state, action, pending] = useActionState<LinkState>(unlinkContactAction.bind(null, propertyId, contactId), null);
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!window.confirm(`¿Quitar a ${name} de este inmueble? El contacto sigue en tu agenda.`)) event.preventDefault();
      }}
      className="shrink-0"
    >
      <Button type="submit" variant="ghost" size="sm" disabled={pending} aria-label={`Desvincular ${name}`}>
        <Unlink /> Desvincular
      </Button>
      {state?.message ? (
        <p role="alert" className="mt-1 text-sm text-destructive">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
