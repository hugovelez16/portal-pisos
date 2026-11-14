"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { FormFeedback } from "@/components/ui/form-feedback";
import { LinksField } from "@/components/ui/links-field";
import { Field, FieldRow } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SERVICE_TYPES } from "@/domain/lease";
import { SERVICE_TYPE_LABELS } from "@/lib/labels";
import type { LeaseFormState } from "../actions";

export type LeaseFormValues = {
  propertyId: string;
  tenantIds: string[];
  startDate: string;
  endDate: string;
  terminationDate: string;
  baseRent: string;
  deposit: string;
  links: string;
  notes: string;
  passThroughServiceTypes: string[];
};

type Props = {
  action: (state: LeaseFormState, formData: FormData) => Promise<LeaseFormState>;
  initial: LeaseFormValues;
  tenants: { id: string; label: string }[];
  submitLabel: string;
  cancelHref: string;
  /** La rescision solo tiene sentido al editar un contrato existente. */
  showTermination?: boolean;
};

function Err({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={id} className="text-sm text-destructive">
      {message}
    </p>
  ) : null;
}

export function LeaseForm({ action, initial, tenants, submitLabel, cancelHref, showTermination }: Props) {
  const [state, formAction, pending] = useActionState(action, null);
  const errors = state?.fieldErrors ?? {};
  const typed = state?.values;
  const values = {
    ...initial,
    ...(typed ?? {}),
    passThroughServiceTypes: typed ? typed.passThroughServiceTypes?.split(",").filter(Boolean) ?? [] : initial.passThroughServiceTypes,
    tenantIds: typed ? typed.tenantIds?.split(",").filter(Boolean) ?? [] : initial.tenantIds,
  } as LeaseFormValues;
  const errorCount = Object.keys(errors).length;
  // React reinicia el formulario tras cada action; remontar los controles hace que tomen lo escrito.
  const stateKey = typed ? Object.values(typed).join("|") : "init";

  const field = (name: keyof LeaseFormValues & keyof typeof errors, label: string, extra: React.ComponentProps<"input"> = {}) => (
    <Field id={name} label={label} error={errors[name]}>
      <Input
        id={name}
        name={name}
        defaultValue={values[name] as string}
        aria-invalid={errors[name] ? true : undefined}
        aria-describedby={errors[name] ? `${name}-error` : undefined}
        {...extra}
      />
    </Field>
  );

  return (
    <form action={formAction} className="grid gap-4" noValidate>
      {state?.message ? (
        <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {state.message}
        </p>
      ) : errorCount > 0 ? (
        <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          Revisa los {errorCount} campos marcados para guardar.
        </p>
      ) : null}

      <input type="hidden" name="propertyId" value={values.propertyId} />
      {/* R-ALQ-17: uno o mas cotitulares, todos iguales. */}
      <fieldset className="grid gap-2" aria-describedby={errors.tenantIds ? "tenantIds-error" : undefined}>
        <legend className="text-sm font-medium">Inquilinos del contrato</legend>
        <div key={stateKey} className="flex flex-wrap gap-x-4 gap-y-2">
          {tenants.map((t) => (
            <label key={t.id} className="inline-flex items-center gap-2 text-sm">
              <input type="checkbox" name="tenantIds" value={t.id} defaultChecked={values.tenantIds.includes(t.id)} className="size-4" />
              <span data-sensitive>{t.label}</span>
            </label>
          ))}
        </div>
        <Err id="tenantIds-error" message={errors.tenantIds} />
        {tenants.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Aún no tienes inquilinos. <Link href="/inquilinos/nuevo" className="underline">Añade uno</Link> primero.
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">Marca todos los que firman el contrato; son cotitulares en pie de igualdad.</p>
        )}
      </fieldset>

      <FieldRow>
        {field("startDate", "Fecha de inicio", { type: "date" })}
        {field("endDate", "Fecha de fin", { type: "date" })}
        {field("baseRent", "Renta mensual (€)", { inputMode: "decimal", placeholder: "700,00" })}
        {field("deposit", "Fianza (€, opcional)", { inputMode: "decimal", placeholder: "1400,00" })}
        {showTermination ? field("terminationDate", "Fecha de rescisión (opcional)", { type: "date" }) : null}
      </FieldRow>

      <fieldset className="grid gap-2">
        <legend className="text-sm font-medium">Suministros que se repercuten al inquilino</legend>
        <div key={stateKey} className="flex flex-wrap gap-x-4 gap-y-2">
          {SERVICE_TYPES.map((type) => (
            <label key={type} className="inline-flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="passThroughServiceTypes"
                value={type}
                defaultChecked={values.passThroughServiceTypes.includes(type)}
                className="size-4"
              />
              {SERVICE_TYPE_LABELS[type]}
            </label>
          ))}
        </div>
        <Err id="passThroughServiceTypes-error" message={errors.passThroughServiceTypes} />
      </fieldset>

      <LinksField defaultValue={values.links} error={errors.links} />
      <Field id="notes" label="Notas" optional>
        <Textarea id="notes" name="notes" rows={3} defaultValue={values.notes} />
      </Field>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          {submitLabel}
        </Button>
        <Button asChild variant="outline">
          <Link href={cancelHref}>Cancelar</Link>
        </Button>
      </div>
      <FormFeedback state={state} />
    </form>
  );
}
