"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { FormFeedback } from "@/components/ui/form-feedback";
import { LinksField } from "@/components/ui/links-field";
import { Field, FieldRow } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { KIND_LABELS } from "@/lib/labels";
import type { TransactionFormState } from "../actions";

export type FormValues = {
  propertyId: string;
  kind: "income" | "expense";
  date: string;
  amount: string;
  categoryId: string;
  serviceContractId: string;
  /** R-MOV-42: contrato de alquiler elegido en el alta (no forma parte del esquema). */
  leaseId?: string;
  links: string;
  notes: string;
};

type Option = { id: string; label: string };
type CategoryOption = Option & { kind: "income" | "expense" };
type ContractOption = Option & { propertyId: string };

const SERVICE_PREFIX = "service:";
const LEASE_PREFIX = "lease:";

type Props = {
  action: (state: TransactionFormState, formData: FormData) => Promise<TransactionFormState>;
  initial: FormValues;
  properties: Option[];
  categories: CategoryOption[];
  /** R-MOV-09, R-MOV-10: contratos de servicio que se pueden enlazar (se filtran por inmueble). */
  contracts?: ContractOption[];
  /** R-MOV-42: si se da (alta), el selector "Vincular a" ofrece tambien contratos de alquiler. */
  leases?: ContractOption[];
  submitLabel: string;
  cancelHref: string;
  /** Alta rapida: solo los campos obligatorios. */
  compact?: boolean;
  /** R-REC-22: campos ocultos de la ocurrencia que se confirma. */
  hiddenFields?: Record<string, string>;
};

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={id} className="text-sm text-destructive">
      {message}
    </p>
  ) : null;
}

export function TransactionForm({
  action,
  initial,
  properties,
  categories,
  contracts = [],
  leases,
  submitLabel,
  cancelHref,
  compact,
  hiddenFields = {},
}: Props) {
  const [state, formAction, pending] = useActionState(action, null);
  const errors = state?.fieldErrors ?? {};
  const values = { ...initial, ...(state?.values ?? {}) } as FormValues;
  const [kind, setKind] = useState<"income" | "expense">(values.kind);
  const [propertyId, setPropertyId] = useState(values.propertyId);
  const visiblePropertyId = state?.values?.propertyId ?? propertyId;
  const contractOptions = contracts.filter((c) => c.propertyId === visiblePropertyId);
  const initialLink = values.leaseId ? `${LEASE_PREFIX}${values.leaseId}` : values.serviceContractId ? `${SERVICE_PREFIX}${values.serviceContractId}` : "";
  const [link, setLink] = useState(initialLink);
  const visibleKind = state?.values?.kind ? (state.values.kind as "income" | "expense") : kind;
  // R-MOV-42, R-MOV-44: contratos del inmueble elegido; los de alquiler solo con un ingreso.
  // Si lo elegido deja de ser ofrecido (otro inmueble u otro tipo), el selector se vacia.
  const linkOptions = [
    ...contractOptions.map((c) => ({ value: `${SERVICE_PREFIX}${c.id}`, label: `Servicio: ${c.label}` })),
    ...(visibleKind === "income" ? (leases ?? []).filter((l) => l.propertyId === visiblePropertyId).map((l) => ({ value: `${LEASE_PREFIX}${l.id}`, label: `Alquiler: ${l.label}` })) : []),
  ];
  const selectedLink = linkOptions.some((o) => o.value === link) ? link : "";
  const options = categories.filter((c) => c.kind === visibleKind || c.id === values.categoryId);
  const errorCount = Object.keys(errors).length;
  // React reinicia el formulario tras cada action; remontar los select hace que tomen lo escrito.
  const stateKey = state?.values ? Object.values(state.values).join("|") : "init";
  const id = (name: string) => `${compact ? "q" : "m"}-${name}`;

  return (
    <form action={formAction} className="grid gap-4" noValidate>
      {Object.entries(hiddenFields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      {state?.message ? (
        <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {state.message}
        </p>
      ) : errorCount > 0 ? (
        <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          Revisa los {errorCount} campos marcados para guardar.
        </p>
      ) : null}

      <fieldset className="grid gap-1.5">
        <legend className="text-sm font-medium">Tipo</legend>
        <div className="inline-flex h-9 items-center self-start rounded-lg bg-muted p-1 text-muted-foreground">
          {(["expense", "income"] as const).map((value) => (
            <label
              key={value}
              className="inline-flex h-7 cursor-pointer items-center rounded-md px-3 text-sm font-medium has-[:checked]:bg-background has-[:checked]:text-foreground has-[:checked]:shadow-sm"
            >
              <input
                type="radio"
                name="kind"
                value={value}
                checked={visibleKind === value}
                onChange={() => setKind(value)}
                className="sr-only"
              />
              {KIND_LABELS[value]}
            </label>
          ))}
        </div>
        <FieldError id={id("kind-error")} message={errors.kind} />
      </fieldset>

      <FieldRow>
        <Field id={id("amount")} label="Importe (€)" error={errors.amount}>
          <Input
            id={id("amount")}
            name="amount"
            inputMode="decimal"
            defaultValue={values.amount}
            placeholder="52,00"
            aria-invalid={errors.amount ? true : undefined}
            aria-describedby={errors.amount ? id("amount-error") : undefined}
          />
        </Field>
        <Field id={id("date")} label="Fecha" error={errors.date}>
          <Input
            id={id("date")}
            name="date"
            type="date"
            defaultValue={values.date}
            aria-invalid={errors.date ? true : undefined}
            aria-describedby={errors.date ? id("date-error") : undefined}
          />
        </Field>
        <Field id={id("propertyId")} label="Inmueble" error={errors.propertyId}>
          <Select
            key={stateKey}
            id={id("propertyId")}
            name="propertyId"
            placeholder="Elige un inmueble"
            defaultValue={values.propertyId}
            onValueChange={setPropertyId}
            options={properties.map((p) => ({ value: p.id, label: p.label }))}
            aria-invalid={errors.propertyId ? true : undefined}
            aria-describedby={errors.propertyId ? id("propertyId-error") : undefined}
          />
        </Field>
        <Field id={id("categoryId")} label="Categoría" error={errors.categoryId}>
          <Select
            key={`${visibleKind}-${stateKey}`}
            id={id("categoryId")}
            name="categoryId"
            placeholder="Elige una categoría"
            defaultValue={options.some((c) => c.id === values.categoryId) ? values.categoryId : ""}
            options={options.map((c) => ({ value: c.id, label: c.label }))}
            aria-invalid={errors.categoryId ? true : undefined}
            aria-describedby={errors.categoryId ? id("categoryId-error") : undefined}
          />
        </Field>
      </FieldRow>

      {compact ? null : (
        <>
          {leases ? (
            <Field
              id={id("link")}
              label="Vincular a"
              optional
              error={errors.serviceContractId}
              hint={selectedLink.startsWith(LEASE_PREFIX) ? "Al guardar se abre el cobro de este contrato con la fecha y las notas." : undefined}
            >
              <Select
                id={id("link")}
                placeholder="Sin vincular"
                value={selectedLink}
                onValueChange={setLink}
                options={linkOptions}
                aria-invalid={errors.serviceContractId ? true : undefined}
                aria-describedby={errors.serviceContractId ? id("link-error") : undefined}
              />
              <input type="hidden" name="serviceContractId" value={selectedLink.startsWith(SERVICE_PREFIX) ? selectedLink.slice(SERVICE_PREFIX.length) : ""} />
              <input type="hidden" name="leaseId" value={selectedLink.startsWith(LEASE_PREFIX) ? selectedLink.slice(LEASE_PREFIX.length) : ""} />
            </Field>
          ) : (
            <Field id={id("serviceContractId")} label="Contrato de servicio" optional error={errors.serviceContractId}>
              <Select
                key={`${visiblePropertyId}-${stateKey}`}
                id={id("serviceContractId")}
                name="serviceContractId"
                placeholder="Sin contrato"
                defaultValue={contractOptions.some((c) => c.id === values.serviceContractId) ? values.serviceContractId : ""}
                options={contractOptions.map((c) => ({ value: c.id, label: c.label }))}
                aria-invalid={errors.serviceContractId ? true : undefined}
                aria-describedby={errors.serviceContractId ? id("serviceContractId-error") : undefined}
              />
            </Field>
          )}
          <LinksField defaultValue={values.links} error={errors.links} />
          <Field id={id("notes")} label="Notas" optional>
            <Textarea id={id("notes")} name="notes" rows={3} defaultValue={values.notes} />
          </Field>
        </>
      )}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          {submitLabel}
        </Button>
        {compact ? null : (
          <Button asChild variant="outline">
            <Link href={cancelHref}>Cancelar</Link>
          </Button>
        )}
      </div>
      <FormFeedback state={state} />
    </form>
  );
}
