"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { saveIssuerAction, type IssuerState } from "../actions";
import type { Issuer } from "../formal";

/** R-RCB-12: datos de quien cobra (nombre o razon social, NIF y domicilio). */
export function IssuerForm({ issuer }: { issuer: Issuer | null }) {
  const [state, action, pending] = useActionState<IssuerState, FormData>(saveIssuerAction, null);
  return (
    <form action={action} noValidate className="grid gap-4 p-4 sm:p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="r-nombre" label="Nombre o razón social">
          <Input id="r-nombre" name="nombre" defaultValue={issuer?.issuerName ?? ""} maxLength={200} />
        </Field>
        <Field id="r-nif" label="NIF">
          <Input id="r-nif" name="nif" defaultValue={issuer?.issuerId ?? ""} maxLength={40} />
        </Field>
      </div>
      <Field id="r-domicilio" label="Domicilio">
        <Input id="r-domicilio" name="domicilio" defaultValue={issuer?.issuerAddress ?? ""} maxLength={300} />
      </Field>
      <div className="flex items-center justify-end gap-4">
        {state?.ok ? <p role="status" className="text-sm text-muted-foreground">Guardado</p> : null}
        <Button type="submit" disabled={pending}>Guardar</Button>
      </div>
    </form>
  );
}
