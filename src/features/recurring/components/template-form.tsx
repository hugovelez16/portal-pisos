"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldRow, fieldDescribedBy } from "@/components/ui/field";
import { FormFeedback } from "@/components/ui/form-feedback";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { KIND_LABELS, PERIODICITY_LABELS } from "@/lib/labels";
import type { TemplateFormState } from "../actions";
import type { TemplateFormValues } from "../queries";

type Option = { id: string; label: string };
type CategoryOption = Option & { kind: "income" | "expense" };
type ContractOption = Option & { propertyId: string };

type Props = {
  action: (state: TemplateFormState, formData: FormData) => Promise<TemplateFormState>;
  initial: TemplateFormValues;
  properties: Option[];
  categories: CategoryOption[];
  contracts: ContractOption[];
  /** Al editar, el inmueble no cambia. */
  lockProperty?: boolean;
  /** R-REC-12: texto de la renta del contrato en una plantilla de alquiler. */
  leaseSummary?: string;
  submitLabel: string;
  cancelHref: string;
};

const DAY_HINT = "Si el mes es más corto, se usa su último día.";
const START_HINT = "La primera vez que se propone. Debe caer en el día del mes.";
const END_HINT = "Vacía: sin fin.";

export function TemplateForm({
  action,
  initial,
  properties,
  categories,
  contracts,
  lockProperty,
  leaseSummary,
  submitLabel,
  cancelHref,
}: Props) {
  const [state, formAction, pending] = useActionState(action, null);
  const errors = state?.fieldErrors ?? {};
  const values = { ...initial, ...(state?.values ?? {}) } as TemplateFormValues;
  const [kind, setKind] = useState<"income" | "expense">(values.kind);
  const [propertyId, setPropertyId] = useState(values.propertyId);
  const isLease = values.leaseId !== "";
  const visibleKind = state?.values?.kind ? (state.values.kind as "income" | "expense") : kind;
  const visiblePropertyId = lockProperty ? initial.propertyId : (state?.values?.propertyId ?? propertyId);
  const categoryOptions = categories.filter((c) => c.kind === visibleKind || c.id === values.categoryId);
  const contractOptions = contracts.filter((c) => c.propertyId === visiblePropertyId);
  const errorCount = Object.keys(errors).length;
  const stateKey = state?.values ? Object.values(state.values).join("|") : "init";
  const described = (name: keyof TemplateFormValues, hint?: string) =>
    fieldDescribedBy(`r-${name}`, { error: errors[name as keyof typeof errors], hint });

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

      <input type="hidden" name="leaseId" value={values.leaseId} />
      {lockProperty ? <input type="hidden" name="propertyId" value={initial.propertyId} /> : null}

      {isLease ? (
        <>
          {/* R-REC-12: ingreso mensual de la categoria Alquiler; el importe es la renta del contrato. */}
          <input type="hidden" name="kind" value="income" />
          <input type="hidden" name="periodicity" value="monthly" />
          <input type="hidden" name="categoryId" value={values.categoryId} />
          <p className="rounded-md bg-muted p-3 text-sm">
            Cobro mensual de la renta base{leaseSummary ? <> (<span data-sensitive>{leaseSummary}</span>)</> : null}. Al confirmar
            se abre el cobro con la renta vigente; los suministros repercutidos se añaden a mano.
          </p>
        </>
      ) : (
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
        </fieldset>
      )}

      <FieldRow>
        {lockProperty ? null : (
          <Field id="r-propertyId" label="Inmueble" error={errors.propertyId}>
            <Select
              key={`p-${stateKey}`}
              id="r-propertyId"
              name="propertyId"
              placeholder="Elige un inmueble"
              defaultValue={values.propertyId}
              onValueChange={setPropertyId}
              options={properties.map((p) => ({ value: p.id, label: p.label }))}
              aria-invalid={errors.propertyId ? true : undefined}
              aria-describedby={described("propertyId")}
            />
          </Field>
        )}
        {isLease ? null : (
          <>
            <Field id="r-categoryId" label="Categoría" error={errors.categoryId}>
              <Select
                key={`c-${visibleKind}-${stateKey}`}
                id="r-categoryId"
                name="categoryId"
                placeholder="Elige una categoría"
                defaultValue={categoryOptions.some((c) => c.id === values.categoryId) ? values.categoryId : ""}
                options={categoryOptions.map((c) => ({ value: c.id, label: c.label }))}
                aria-invalid={errors.categoryId ? true : undefined}
                aria-describedby={described("categoryId")}
              />
            </Field>
            <Field id="r-amount" label="Importe (€)" error={errors.amount}>
              <Input
                id="r-amount"
                name="amount"
                inputMode="decimal"
                defaultValue={values.amount}
                placeholder="60,00"
                data-sensitive
                aria-invalid={errors.amount ? true : undefined}
                aria-describedby={described("amount")}
              />
            </Field>
            <Field id="r-periodicity" label="Periodicidad" error={errors.periodicity}>
              <Select
                key={`f-${stateKey}`}
                id="r-periodicity"
                name="periodicity"
                defaultValue={values.periodicity}
                options={Object.entries(PERIODICITY_LABELS).map(([value, label]) => ({ value, label }))}
                aria-invalid={errors.periodicity ? true : undefined}
                aria-describedby={described("periodicity")}
              />
            </Field>
          </>
        )}
        <Field id="r-dayOfMonth" label="Día del mes" error={errors.dayOfMonth} hint={DAY_HINT}>
          <Input
            id="r-dayOfMonth"
            name="dayOfMonth"
            type="number"
            min={1}
            max={31}
            defaultValue={values.dayOfMonth}
            aria-invalid={errors.dayOfMonth ? true : undefined}
            aria-describedby={described("dayOfMonth", DAY_HINT)}
          />
        </Field>
        <Field id="r-startDate" label="Primera fecha" error={errors.startDate} hint={START_HINT}>
          <Input
            id="r-startDate"
            name="startDate"
            type="date"
            defaultValue={values.startDate}
            aria-invalid={errors.startDate ? true : undefined}
            aria-describedby={described("startDate", START_HINT)}
          />
        </Field>
        <Field id="r-endDate" label="Fecha de fin" optional error={errors.endDate} hint={END_HINT}>
          <Input
            id="r-endDate"
            name="endDate"
            type="date"
            defaultValue={values.endDate}
            aria-invalid={errors.endDate ? true : undefined}
            aria-describedby={described("endDate", END_HINT)}
          />
        </Field>
      </FieldRow>

      {isLease ? null : (
        <Field id="r-serviceContractId" label="Contrato de servicio" optional error={errors.serviceContractId}>
          <Select
            key={`s-${visiblePropertyId}-${stateKey}`}
            id="r-serviceContractId"
            name="serviceContractId"
            placeholder="Sin contrato"
            defaultValue={contractOptions.some((c) => c.id === values.serviceContractId) ? values.serviceContractId : ""}
            options={contractOptions.map((c) => ({ value: c.id, label: c.label }))}
            aria-invalid={errors.serviceContractId ? true : undefined}
            aria-describedby={described("serviceContractId")}
          />
        </Field>
      )}
      <Field id="r-notes" label="Notas" optional>
        <Textarea id="r-notes" name="notes" rows={3} defaultValue={values.notes} data-sensitive />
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
