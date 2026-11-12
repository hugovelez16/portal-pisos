"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  receiptUrl: string;
  notes: string;
};

type Option = { id: string; label: string };
type CategoryOption = Option & { kind: "income" | "expense" };
type ContractOption = Option & { propertyId: string };

type Props = {
  action: (state: TransactionFormState, formData: FormData) => Promise<TransactionFormState>;
  initial: FormValues;
  properties: Option[];
  categories: CategoryOption[];
  /** R-MOV-09, R-MOV-10: contratos de servicio que se pueden enlazar (se filtran por inmueble). */
  contracts?: ContractOption[];
  submitLabel: string;
  cancelHref: string;
  /** Alta rapida: solo los campos obligatorios. */
  compact?: boolean;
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
  submitLabel,
  cancelHref,
  compact,
}: Props) {
  const [state, formAction, pending] = useActionState(action, null);
  const errors = state?.fieldErrors ?? {};
  const values = { ...initial, ...(state?.values ?? {}) } as FormValues;
  const [kind, setKind] = useState<"income" | "expense">(values.kind);
  const [propertyId, setPropertyId] = useState(values.propertyId);
  const visiblePropertyId = state?.values?.propertyId ?? propertyId;
  const contractOptions = contracts.filter((c) => c.propertyId === visiblePropertyId);
  const visibleKind = state?.values?.kind ? (state.values.kind as "income" | "expense") : kind;
  const options = categories.filter((c) => c.kind === visibleKind || c.id === values.categoryId);
  const errorCount = Object.keys(errors).length;
  // React reinicia el formulario tras cada action; remontar los select hace que tomen lo escrito.
  const stateKey = state?.values ? Object.values(state.values).join("|") : "init";
  const id = (name: string) => `${compact ? "q" : "m"}-${name}`;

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

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid content-start gap-1.5">
          <Label htmlFor={id("amount")}>Importe (€)</Label>
          <Input
            id={id("amount")}
            name="amount"
            inputMode="decimal"
            defaultValue={values.amount}
            placeholder="52,00"
            aria-invalid={errors.amount ? true : undefined}
            aria-describedby={errors.amount ? id("amount-error") : undefined}
          />
          <FieldError id={id("amount-error")} message={errors.amount} />
        </div>
        <div className="grid content-start gap-1.5">
          <Label htmlFor={id("date")}>Fecha</Label>
          <Input
            id={id("date")}
            name="date"
            type="date"
            defaultValue={values.date}
            aria-invalid={errors.date ? true : undefined}
            aria-describedby={errors.date ? id("date-error") : undefined}
          />
          <FieldError id={id("date-error")} message={errors.date} />
        </div>
        <div className="grid content-start gap-1.5">
          <Label htmlFor={id("propertyId")}>Inmueble</Label>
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
          <FieldError id={id("propertyId-error")} message={errors.propertyId} />
        </div>
        <div className="grid content-start gap-1.5">
          <Label htmlFor={id("categoryId")}>Categoría</Label>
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
          <FieldError id={id("categoryId-error")} message={errors.categoryId} />
        </div>
      </div>

      {compact ? null : (
        <>
          <div className="grid gap-1.5">
            <Label htmlFor={id("serviceContractId")}>
              Contrato de servicio <span className="font-normal text-muted-foreground">(opcional)</span>
            </Label>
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
            <FieldError id={id("serviceContractId-error")} message={errors.serviceContractId} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={id("receiptUrl")}>
              Justificante <span className="font-normal text-muted-foreground">(opcional)</span>
            </Label>
            <Input
              id={id("receiptUrl")}
              name="receiptUrl"
              type="url"
              defaultValue={values.receiptUrl}
              placeholder="https://drive.google.com/..."
              aria-invalid={errors.receiptUrl ? true : undefined}
              aria-describedby={errors.receiptUrl ? id("receiptUrl-error") : id("receiptUrl-hint")}
            />
            {errors.receiptUrl ? (
              <FieldError id={id("receiptUrl-error")} message={errors.receiptUrl} />
            ) : (
              <p id={id("receiptUrl-hint")} className="text-xs text-muted-foreground">
                Un enlace a tu nube. No lo abrimos ni comprobamos.
              </p>
            )}
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={id("notes")}>
              Notas <span className="font-normal text-muted-foreground">(opcional)</span>
            </Label>
            <Textarea id={id("notes")} name="notes" rows={3} defaultValue={values.notes} />
          </div>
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
    </form>
  );
}
