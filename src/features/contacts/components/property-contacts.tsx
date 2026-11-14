"use client";

import Link from "next/link";
import { Link2, Unlink } from "lucide-react";
import { useActionState, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { linkContactAction, unlinkContactAction, type LinkState } from "../actions";

/** R-CON-12, R-CON-13: vincula un contacto existente al inmueble. */
export function LinkContactForm({ propertyId, options }: { propertyId: string; options: { id: string; label: string }[] }) {
  const ref = useRef<HTMLFormElement>(null);
  // El desplegable guarda su valor en estado: remontarlo lo deja vacio tras vincular.
  const [resetKey, setResetKey] = useState(0);
  const [state, action, pending] = useActionState<LinkState, FormData>(async (prev, formData) => {
    const result = await linkContactAction(propertyId, prev, formData);
    if (result?.ok) {
      ref.current?.reset();
      setResetKey((k) => k + 1);
    }
    return result;
  }, null);

  if (options.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No quedan contactos por vincular. Crea uno en <Link href="/contactos/nuevo" className="underline underline-offset-4">Contactos</Link>.
      </p>
    );
  }
  return (
    <form ref={ref} action={action} className="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-[1fr_auto] sm:items-start">
      <Field id="contactId" label="Vincular un contacto de tu agenda">
        <Select
          key={resetKey}
          id="contactId"
          name="contactId"
          defaultValue=""
          placeholder="Elige un contacto"
          options={options.map((option) => ({ value: option.id, label: option.label }))}
        />
      </Field>
      <Button type="submit" disabled={pending} className="sm:mt-5">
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
