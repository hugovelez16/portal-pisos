"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SERVICE_TYPES } from "@/domain/lease";
import { SERVICE_TYPE_LABELS } from "@/lib/labels";
import type { LeaseFormState } from "../actions";

export type LeaseFormValues = {
  propertyId: string;
  tenantId: string;
  startDate: string;
  endDate: string;
  terminationDate: string;
  baseRent: string;
  deposit: string;
  signedContractUrl: string;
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

const selectClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive";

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
  } as LeaseFormValues;
  const errorCount = Object.keys(errors).length;
  // React reinicia el formulario tras cada action; remontar los controles hace que tomen lo escrito.
  const stateKey = typed ? Object.values(typed).join("|") : "init";

  const field = (name: keyof LeaseFormValues & keyof typeof errors, label: string, extra: React.ComponentProps<"input"> = {}) => (
    <div className="grid gap-1.5">
      <Label htmlFor={name}>{label}</Label>
      <Input
        id={name}
        name={name}
        defaultValue={values[name] as string}
        aria-invalid={errors[name] ? true : undefined}
        aria-describedby={errors[name] ? `${name}-error` : undefined}
        {...extra}
      />
      <Err id={`${name}-error`} message={errors[name]} />
    </div>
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
      <div className="grid gap-1.5">
        <Label htmlFor="tenantId">Inquilino titular</Label>
        <select
          key={stateKey}
          id="tenantId"
          name="tenantId"
          defaultValue={values.tenantId}
          className={selectClass}
          aria-invalid={errors.tenantId ? true : undefined}
          aria-describedby={errors.tenantId ? "tenantId-error" : undefined}
        >
          <option value="">Elige un inquilino</option>
          {tenants.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
        <Err id="tenantId-error" message={errors.tenantId} />
        {tenants.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Aún no tienes inquilinos. <Link href="/inquilinos/nuevo" className="underline">Añade uno</Link> primero.
          </p>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {field("startDate", "Fecha de inicio", { type: "date" })}
        {field("endDate", "Fecha de fin", { type: "date" })}
        {field("baseRent", "Renta mensual (€)", { inputMode: "decimal", placeholder: "700,00" })}
        {field("deposit", "Fianza (€, opcional)", { inputMode: "decimal", placeholder: "1400,00" })}
        {showTermination ? field("terminationDate", "Fecha de rescisión (opcional)", { type: "date" }) : null}
      </div>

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

      {field("signedContractUrl", "Enlace al contrato firmado (opcional)", { type: "url", placeholder: "https://drive.google.com/..." })}
      <div className="grid gap-1.5">
        <Label htmlFor="notes">
          Notas <span className="font-normal text-muted-foreground">(opcional)</span>
        </Label>
        <Textarea id="notes" name="notes" rows={3} defaultValue={values.notes} />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          {submitLabel}
        </Button>
        <Button asChild variant="outline">
          <Link href={cancelHref}>Cancelar</Link>
        </Button>
      </div>
    </form>
  );
}
