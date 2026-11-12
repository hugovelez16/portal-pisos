"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatCents, parseAmountToCents } from "@/domain/transaction";
import { SERVICE_TYPE_LABELS } from "@/lib/labels";
import type { CollectionFormState } from "../actions";
import type { SourceExpenseOption } from "../queries";

export type CollectionLineValues = { serviceType: string; sourceExpenseId: string; amount: string };
export type CollectionFormValues = {
  date: string;
  baseAmount: string;
  receiptUrl: string;
  notes: string;
  lines: CollectionLineValues[];
};

type Props = {
  action: (state: CollectionFormState, formData: FormData) => Promise<CollectionFormState>;
  initial: CollectionFormValues;
  /** Tipos de servicio que repercute el contrato (R-MOV-35, R-ALQ-19). */
  serviceTypes: string[];
  expenses: SourceExpenseOption[];
  baseRentHint: string;
  submitLabel: string;
  cancelHref: string;
  contractHref: string;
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

function formatDate(iso: string): string {
  const [year, month, day] = iso.split("-");
  return `${day}/${month}/${year}`;
}

function label(type: string): string {
  return SERVICE_TYPE_LABELS[type as keyof typeof SERVICE_TYPE_LABELS] ?? type;
}

/** R-MOV-20: la diferencia con la factura es informativa, no un error. */
function difference(line: CollectionLineValues, expenses: SourceExpenseOption[]): string | null {
  const expense = expenses.find((item) => item.id === line.sourceExpenseId);
  const cents = parseAmountToCents(line.amount);
  if (!expense || cents === null) return null;
  const diff = expense.amountCents - cents;
  if (diff === 0) return `Repercutes ${formatCents(cents)}, igual que la factura.`;
  return diff > 0
    ? `Repercutes ${formatCents(cents)} de una factura de ${formatCents(expense.amountCents)}: asumes ${formatCents(diff)}.`
    : `Repercutes ${formatCents(cents)} de una factura de ${formatCents(expense.amountCents)}: cobras ${formatCents(-diff)} de más.`;
}

export function CollectionForm({ action, initial, serviceTypes, expenses, baseRentHint, submitLabel, cancelHref, contractHref }: Props) {
  const [state, setState] = useState<CollectionFormState>(null);
  const [pending, startTransition] = useTransition();
  const [values, setValues] = useState<CollectionFormValues>(initial);
  const errors = state?.fieldErrors ?? {};
  const errorCount = Object.keys(errors).length;

  const total = [values.baseAmount, ...values.lines.map((line) => line.amount)].reduce(
    (sum, value) => sum + (parseAmountToCents(value) ?? 0),
    0,
  );
  const set = <K extends keyof CollectionFormValues>(key: K, value: CollectionFormValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }));
  const setLine = (index: number, patch: Partial<CollectionLineValues>) =>
    set(
      "lines",
      values.lines.map((line, i) => (i === index ? { ...line, ...patch } : line)),
    );

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    // Sin useActionState: React no vacia el formulario tras un error y se conserva lo escrito.
    startTransition(async () => setState(await action(null, formData)));
  }

  return (
    <form onSubmit={submit} className="grid max-w-3xl gap-6" noValidate>
      {state?.message ? (
        <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {state.message}
        </p>
      ) : errorCount > 0 ? (
        <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          Revisa los {errorCount} campos marcados para guardar el cobro.
        </p>
      ) : null}

      <div className="grid gap-1.5 sm:max-w-xs">
        <Label htmlFor="date">Fecha</Label>
        <Input
          id="date"
          name="date"
          type="date"
          value={values.date}
          onChange={(event) => set("date", event.target.value)}
          aria-invalid={errors.date ? true : undefined}
          aria-describedby={errors.date ? "date-error" : undefined}
        />
        <Err id="date-error" message={errors.date} />
      </div>

      <fieldset className="grid gap-3">
        <legend className="font-display text-xl font-semibold">Líneas</legend>
        <div className="rounded-xl border bg-card text-card-foreground">
          <div className="grid gap-3 p-4 sm:grid-cols-12 sm:items-end">
            <div className="sm:col-span-8">
              <p className="font-medium">Renta base</p>
              <p className="text-xs text-muted-foreground">{baseRentHint}</p>
            </div>
            <div className="grid gap-1.5 sm:col-span-4">
              <Label htmlFor="baseAmount">Importe de la renta base (€)</Label>
              <Input
                id="baseAmount"
                name="baseAmount"
                inputMode="decimal"
                className="text-right"
                value={values.baseAmount}
                onChange={(event) => set("baseAmount", event.target.value)}
                aria-invalid={errors.baseAmount ? true : undefined}
                aria-describedby={errors.baseAmount ? "baseAmount-error" : undefined}
              />
              <Err id="baseAmount-error" message={errors.baseAmount} />
            </div>
          </div>

          {values.lines.map((line, index) => {
            const diff = difference(line, expenses);
            return (
              <div key={index} className="grid gap-3 border-t p-4 sm:grid-cols-12 sm:items-start" data-testid="passthrough-line">
                <div className="grid gap-1.5 sm:col-span-3">
                  <Label htmlFor={`lineServiceType-${index}`}>Suministro {index + 1}</Label>
                  <select
                    id={`lineServiceType-${index}`}
                    name="lineServiceType"
                    className={selectClass}
                    value={line.serviceType}
                    onChange={(event) => setLine(index, { serviceType: event.target.value })}
                    aria-invalid={errors[`line.${index}.serviceType`] ? true : undefined}
                  >
                    <option value="">Elige</option>
                    {[...new Set([...serviceTypes, line.serviceType].filter(Boolean))].map((type) => (
                      <option key={type} value={type}>
                        {label(type)}
                      </option>
                    ))}
                  </select>
                  <Err id={`line-${index}-type-error`} message={errors[`line.${index}.serviceType`]} />
                </div>
                <div className="grid gap-1.5 sm:col-span-5">
                  <Label htmlFor={`lineSourceExpenseId-${index}`}>Factura de origen {index + 1}</Label>
                  <select
                    id={`lineSourceExpenseId-${index}`}
                    name="lineSourceExpenseId"
                    className={selectClass}
                    value={line.sourceExpenseId}
                    onChange={(event) => setLine(index, { sourceExpenseId: event.target.value })}
                    aria-invalid={errors[`line.${index}.sourceExpenseId`] ? true : undefined}
                  >
                    <option value="">Sin factura</option>
                    {expenses.map((expense) => (
                      <option key={expense.id} value={expense.id}>
                        {expense.categoryName} {formatDate(expense.date)} · {formatCents(expense.amountCents)}
                      </option>
                    ))}
                  </select>
                  <Err id={`line-${index}-source-error`} message={errors[`line.${index}.sourceExpenseId`]} />
                </div>
                <div className="grid gap-1.5 sm:col-span-3">
                  <Label htmlFor={`lineAmount-${index}`}>Importe del suministro {index + 1} (€)</Label>
                  <Input
                    id={`lineAmount-${index}`}
                    name="lineAmount"
                    inputMode="decimal"
                    className="text-right"
                    value={line.amount}
                    onChange={(event) => setLine(index, { amount: event.target.value })}
                    aria-invalid={errors[`line.${index}.amount`] ? true : undefined}
                  />
                  <Err id={`line-${index}-amount-error`} message={errors[`line.${index}.amount`]} />
                </div>
                <button
                  type="button"
                  aria-label={`Quitar suministro ${index + 1}`}
                  onClick={() =>
                    set(
                      "lines",
                      values.lines.filter((_, i) => i !== index),
                    )
                  }
                  className="inline-flex size-9 items-center justify-center rounded-md hover:bg-accent sm:col-span-1 sm:mt-6"
                >
                  <X className="size-4" />
                </button>
                {diff ? <p className="text-xs text-muted-foreground sm:col-span-12">{diff}</p> : null}
              </div>
            );
          })}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t p-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={serviceTypes.length === 0}
              onClick={() => set("lines", [...values.lines, { serviceType: serviceTypes[0] ?? "", sourceExpenseId: "", amount: "" }])}
            >
              <Plus /> Añadir suministro
            </Button>
            <p className="text-xs text-muted-foreground">
              {serviceTypes.length === 0 ? (
                <>
                  El contrato no repercute suministros. Edítalo en el{" "}
                  <Link href={contractHref} className="text-primary underline-offset-4 hover:underline">
                    contrato
                  </Link>
                  .
                </>
              ) : (
                <>El contrato repercute {serviceTypes.map(label).join(", ").toLowerCase()}.</>
              )}
            </p>
          </div>
          <div className="flex items-center justify-between gap-3 rounded-b-xl border-t bg-muted px-4 py-3">
            <span className="text-sm font-medium">Total del cobro</span>
            <span className="font-display text-2xl font-semibold" aria-live="polite" data-testid="collection-total">
              {formatCents(total)}
            </span>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">El total es la suma de las líneas y se recalcula solo.</p>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="receiptUrl">Justificante</Label>
          <Input
            id="receiptUrl"
            name="receiptUrl"
            placeholder="https://..."
            value={values.receiptUrl}
            onChange={(event) => set("receiptUrl", event.target.value)}
            aria-invalid={errors.receiptUrl ? true : undefined}
            aria-describedby={errors.receiptUrl ? "receiptUrl-error" : undefined}
          />
          <Err id="receiptUrl-error" message={errors.receiptUrl} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="notes">Notas</Label>
          <Input id="notes" name="notes" placeholder="Opcional" value={values.notes} onChange={(event) => set("notes", event.target.value)} />
        </div>
      </div>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button asChild variant="outline">
          <Link href={cancelHref}>Cancelar</Link>
        </Button>
        <Button type="submit" disabled={pending}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
