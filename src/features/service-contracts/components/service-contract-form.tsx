"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldRow, fieldDescribedBy } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { HOLDERS, PERIODICITIES, SERVICE_TYPES } from "@/domain/service-contract";
import { HOLDER_LABELS, PERIODICITY_LABELS, SERVICE_TYPE_LABELS } from "@/lib/labels";
import type { ServiceContractFormState } from "../actions";

export type ServiceContractFormValues = {
  serviceType: string;
  provider: string;
  contractNumber: string;
  holder: string;
  tenantId: string;
  holderName: string;
  contactId: string;
  referenceAmount: string;
  periodicity: string;
  startDate: string;
  endDate: string;
  renewalDate: string;
  documentUrl: string;
  notes: string;
};

type Option = { id: string; label: string };

type Props = {
  action: (state: ServiceContractFormState, formData: FormData) => Promise<ServiceContractFormState>;
  initial: ServiceContractFormValues;
  tenants: Option[];
  contacts: Option[];
  submitLabel: string;
  cancelHref: string;
};

export function ServiceContractForm({ action, initial, tenants, contacts, submitLabel, cancelHref }: Props) {
  const [state, formAction, pending] = useActionState(action, null);
  const errors = state?.fieldErrors ?? {};
  const values = { ...initial, ...(state?.values ?? {}) };
  const [holder, setHolder] = useState(values.holder);
  const visibleHolder = state?.values?.holder ?? holder;
  const errorCount = Object.keys(errors).length;
  // React reinicia el formulario tras cada action; remontar los controles hace que tomen lo escrito.
  const stateKey = state?.values ? Object.values(state.values).join("|") : "init";

  const text = (name: keyof ServiceContractFormValues, label: string, extra: React.ComponentProps<"input"> = {}) => (
    <Field id={name} label={label} error={errors[name]}>
      <Input
        id={name}
        name={name}
        defaultValue={values[name]}
        aria-invalid={errors[name] ? true : undefined}
        aria-describedby={errors[name] ? `${name}-error` : undefined}
        {...extra}
      />
    </Field>
  );

  const select = (name: "serviceType" | "holder" | "tenantId" | "contactId" | "periodicity", label: string, empty: string, options: Option[], onValueChange?: (value: string) => void) => (
    <Field id={name} label={label} error={errors[name]}>
      <Select
        key={`${name}-${stateKey}`}
        id={name}
        name={name}
        defaultValue={values[name]}
        // "Elige..." es un aviso sin valor; "Sin..." es una opcion real que vacia el campo.
        placeholder={empty.startsWith("Elige") ? empty : undefined}
        options={[...(empty.startsWith("Elige") ? [] : [{ value: "", label: empty }]), ...options.map((o) => ({ value: o.id, label: o.label }))]}
        onValueChange={onValueChange}
        aria-invalid={errors[name] ? true : undefined}
        aria-describedby={errors[name] ? `${name}-error` : undefined}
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

      <FieldRow>
        {select("serviceType", "Tipo de servicio", "Elige un tipo", SERVICE_TYPES.map((t) => ({ id: t, label: SERVICE_TYPE_LABELS[t] })))}
        {text("provider", "Proveedor", { placeholder: "Iberdrola" })}
        {text("contractNumber", "Número de contrato o póliza (opcional)")}
        {select("contactId", "Contacto de la agenda (opcional)", "Sin contacto", contacts)}
        {select("holder", "Titular", "Elige el titular", HOLDERS.map((h) => ({ id: h, label: HOLDER_LABELS[h] })), setHolder)}
        {visibleHolder === "tenant" ? select("tenantId", "Inquilino titular", "Elige un inquilino", tenants) : null}
        {visibleHolder === "other" ? text("holderName", "Nombre del titular") : null}
      </FieldRow>
      {visibleHolder === "tenant" && tenants.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          Aún no tienes inquilinos. <Link href="/inquilinos/nuevo" className="underline">Añade uno</Link> primero.
        </p>
      ) : null}

      <FieldRow>
        {text("referenceAmount", "Importe de referencia (€, opcional)", { inputMode: "decimal", placeholder: "52,00" })}
        {select("periodicity", "Periodicidad (opcional)", "Sin periodicidad", PERIODICITIES.map((p) => ({ id: p, label: PERIODICITY_LABELS[p] })))}
        {text("startDate", "Fecha de alta (opcional)", { type: "date" })}
        {text("endDate", "Fecha de baja (opcional)", { type: "date" })}
        {text("renewalDate", "Fecha de renovación (opcional)", { type: "date" })}
      </FieldRow>

      <Field id="documentUrl" label="Documento" optional error={errors.documentUrl} hint="Un enlace a tu nube. No lo abrimos ni comprobamos.">
        <Input
          id="documentUrl"
          name="documentUrl"
          type="url"
          defaultValue={values.documentUrl}
          placeholder="https://drive.google.com/..."
          aria-invalid={errors.documentUrl ? true : undefined}
          aria-describedby={fieldDescribedBy("documentUrl", { error: errors.documentUrl, hint: "x" })}
        />
      </Field>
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
    </form>
  );
}
