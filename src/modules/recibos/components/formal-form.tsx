"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FormFeedback } from "@/components/ui/form-feedback";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { issueReceiptAction, type IssueState } from "../actions";
import type { FormalPrefill } from "../receipts";

/** R-RCB-05, R-RCB-07, R-RCB-12: formulario del recibo formal, relleno desde un cobro o en blanco; todo se puede retocar. */
export function FormalReceiptForm({ initial, cobro, issuerReady }: { initial: FormalPrefill; cobro: string | null; issuerReady: boolean }) {
  const [state, action, pending] = useActionState<IssueState, FormData>(issueReceiptAction, null);
  const values = { ...initial, ...state?.values };
  const errors = state?.fieldErrors ?? {};
  const missing = state?.issuerMissing || !issuerReady;
  return (
    <form action={action} noValidate className="grid max-w-xl gap-4 rounded-xl border bg-card p-4 text-card-foreground sm:p-6">
      {missing ? (
        <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          Faltan tus datos para recibos (nombre, NIF y domicilio).{" "}
          <Link href="/ajustes#datos-recibos" className="font-medium underline underline-offset-4">Completarlos en Ajustes</Link>
        </p>
      ) : null}
      {cobro ? <input type="hidden" name="cobro" value={cobro} /> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="fecha" label="Fecha de emisión" error={errors.fecha}>
          <Input id="fecha" name="fecha" type="date" defaultValue={values.fecha} aria-invalid={errors.fecha ? true : undefined} />
        </Field>
        <Field id="periodo" label="Periodo" hint="Por ejemplo, Noviembre 2026." error={errors.periodo}>
          <Input id="periodo" name="periodo" defaultValue={values.periodo} aria-invalid={errors.periodo ? true : undefined} />
        </Field>
      </div>
      <Field id="importe" label="Importe (€)" error={errors.importe}>
        <Input id="importe" name="importe" inputMode="decimal" defaultValue={values.importe} aria-invalid={errors.importe ? true : undefined} />
      </Field>
      <Field id="concepto" label="Concepto" error={errors.concepto}>
        <Input id="concepto" name="concepto" defaultValue={values.concepto} aria-invalid={errors.concepto ? true : undefined} />
      </Field>
      <Field id="paga" label="Quién paga" hint="Si son varios, sepáralos con comas." error={errors.paga}>
        <Textarea id="paga" name="paga" rows={2} defaultValue={values.paga} aria-invalid={errors.paga ? true : undefined} />
      </Field>
      <Field id="nifs" label="NIF de quien paga" optional error={errors.nifs}>
        <Input id="nifs" name="nifs" defaultValue={values.nifs} />
      </Field>
      <Field id="inmueble" label="Dirección del inmueble" error={errors.inmueble}>
        <Input id="inmueble" name="inmueble" defaultValue={values.inmueble} aria-invalid={errors.inmueble ? true : undefined} />
      </Field>
      <div>
        <Button type="submit" disabled={pending}>Emitir recibo</Button>
      </div>
      <FormFeedback state={state} />
    </form>
  );
}
