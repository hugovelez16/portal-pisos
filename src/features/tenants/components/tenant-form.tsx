"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { TenantFormState } from "../actions";

export type TenantFormValues = {
  name: string;
  idType: string;
  idNumber: string;
  phone: string;
  email: string;
  idDocumentUrl: string;
  notes: string;
};

export const EMPTY_TENANT: TenantFormValues = { name: "", idType: "", idNumber: "", phone: "", email: "", idDocumentUrl: "", notes: "" };

const ID_TYPE_LABELS = { dni: "DNI", nie: "NIE", passport: "Pasaporte", other: "Otro" } as const;

const selectClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive";

type Props = {
  action: (state: TenantFormState, formData: FormData) => Promise<TenantFormState>;
  initial: TenantFormValues;
  submitLabel: string;
  cancelHref: string;
};

function Err({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={id} className="text-sm text-destructive">
      {message}
    </p>
  ) : null;
}

export function TenantForm({ action, initial, submitLabel, cancelHref }: Props) {
  const [state, formAction, pending] = useActionState(action, null);
  const errors = state?.fieldErrors ?? {};
  const values = { ...initial, ...(state?.values ?? {}) };
  const errorCount = Object.keys(errors).length;
  // React reinicia el formulario tras cada action; remontar el select hace que tome lo escrito.
  const stateKey = state?.values ? Object.values(state.values).join("|") : "init";
  const text = (name: keyof TenantFormValues, label: string, extra: React.ComponentProps<"input"> = {}) => (
    <div className="grid gap-1.5">
      <Label htmlFor={name}>{label}</Label>
      <Input
        id={name}
        name={name}
        defaultValue={values[name]}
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

      {text("name", "Nombre y apellidos")}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="idType">Tipo de documento</Label>
          <select
            key={stateKey}
            id="idType"
            name="idType"
            defaultValue={values.idType}
            className={selectClass}
            aria-invalid={errors.idType ? true : undefined}
            aria-describedby={errors.idType ? "idType-error" : undefined}
          >
            <option value="">Sin documento</option>
            {Object.entries(ID_TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <Err id="idType-error" message={errors.idType} />
        </div>
        {text("idNumber", "Número de documento")}
        {text("phone", "Teléfono", { type: "tel", placeholder: "+34 600 123 456" })}
        {text("email", "Email", { type: "email", placeholder: "nombre@dominio.es" })}
      </div>
      {text("idDocumentUrl", "Enlace al documento de identidad", { type: "url", placeholder: "https://drive.google.com/..." })}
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
