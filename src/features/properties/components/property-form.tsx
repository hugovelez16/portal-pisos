"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { PropertyFormState } from "../actions";
import type { Property } from "../queries";
import type { PropertyInput } from "../schema";

type Props = {
  action: (state: PropertyFormState, formData: FormData) => Promise<PropertyFormState>;
  initial?: Partial<Property>;
  submitLabel: string;
  cancelHref: string;
};

const TYPES_OF_STREET = ["Calle", "Avenida", "Plaza", "Paseo", "Camino"];

type FieldProps = {
  name: keyof PropertyInput;
  label: string;
  optional?: boolean;
  hint?: string;
  className?: string;
  error?: string;
  initialValue: string;
} & Omit<React.ComponentProps<"input">, "name" | "className">;

function Field({ name, label, optional, hint, className, error, initialValue, ...rest }: FieldProps) {
  return (
    <div className={`grid gap-1.5 ${className ?? ""}`}>
      <Label htmlFor={name}>
        {label}
        {optional ? <span className="font-normal text-muted-foreground"> (opcional)</span> : null}
      </Label>
      <Input
        id={name}
        name={name}
        defaultValue={initialValue}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${name}-error` : hint ? `${name}-hint` : undefined}
        {...rest}
      />
      {error ? (
        <p id={`${name}-error`} className="text-sm text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={`${name}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function PropertyForm({ action, initial, submitLabel, cancelHref }: Props) {
  const [state, formAction, pending] = useActionState(action, null);
  const errors = state?.fieldErrors ?? {};
  const errorCount = Object.keys(errors).length;

  /** Valor inicial y error de un campo, para pasarlos a `Field`. */
  const ctx = (name: keyof PropertyInput) => ({
    error: errors[name],
    initialValue: state?.values?.[name] ?? (initial?.[name as keyof Property] as string | null | undefined) ?? "",
  });

  return (
    <form action={formAction} className="space-y-8" noValidate>
      {state?.message ? (
        <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {state.message}
        </p>
      ) : errorCount > 0 ? (
        <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          Revisa los {errorCount} campos marcados para guardar.
        </p>
      ) : null}

      <fieldset className="grid gap-4">
        <legend className="font-display text-lg font-semibold">Cómo lo llamas</legend>
        <Field {...ctx("alias")} name="alias" label="Alias" placeholder="Piso Centro" hint="Un nombre corto para las listas." className="md:max-w-sm" />
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-6">
        <legend className="font-display text-lg font-semibold">Dirección</legend>
        <Field {...ctx("streetType")} name="streetType" label="Tipo de vía" list="tipos-via" placeholder="Calle" className="sm:col-span-2" />
        <datalist id="tipos-via">
          {TYPES_OF_STREET.map((type) => (
            <option key={type} value={type} />
          ))}
        </datalist>
        <Field {...ctx("streetName")} name="streetName" label="Nombre de la vía" placeholder="Mayor" className="sm:col-span-3" />
        <Field {...ctx("streetNumber")} name="streetNumber" label="Número" placeholder="12" hint="12, 12 bis o s/n" className="sm:col-span-1" />
        <div className="grid grid-cols-2 gap-4 sm:col-span-6 sm:grid-cols-4">
          <Field {...ctx("block")} name="block" label="Portal" optional />
          <Field {...ctx("staircase")} name="staircase" label="Escalera" optional />
          <Field {...ctx("floor")} name="floor" label="Piso" optional placeholder="2.º" />
          <Field {...ctx("door")} name="door" label="Puerta" optional placeholder="A" />
        </div>
        <Field {...ctx("postalCode")} name="postalCode" label="Código postal" inputMode="numeric" maxLength={5} placeholder="28013" className="sm:col-span-2" />
        <Field {...ctx("municipality")} name="municipality" label="Municipio" placeholder="Madrid" className="sm:col-span-2" />
        <Field {...ctx("province")} name="province" label="Provincia" placeholder="Madrid" className="sm:col-span-2" />
        <Field {...ctx("addressExtra")} name="addressExtra" label="Dirección extra" optional placeholder="Entrada por la calle de atrás" className="sm:col-span-6" />
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="font-display text-lg font-semibold">
          Datos registrales <span className="font-sans text-sm font-normal text-muted-foreground">(opcional)</span>
        </legend>
        <Field
          {...ctx("cadastralReference")}
          name="cadastralReference"
          label="Referencia catastral"
          placeholder="9872023VH5797S0001WX"
          hint="20 letras o números. Puedes pegarla con espacios: la guardamos en mayúsculas y junta."
        />
        <Field
          {...ctx("deedUrl")}
          name="deedUrl"
          label="Enlace a la escritura"
          type="url"
          placeholder="https://drive.google.com/..."
          hint="Un enlace a tu nube. No lo abrimos ni comprobamos."
        />
        <div className="grid gap-1.5 sm:col-span-2">
          <Label htmlFor="landRegistry">Registro de la propiedad</Label>
          <Textarea
            id="landRegistry"
            name="landRegistry"
            rows={2}
            defaultValue={state?.values?.landRegistry ?? initial?.landRegistry ?? ""}
            placeholder="Registro n.º 27 de Madrid, finca 12345"
          />
        </div>
      </fieldset>

      <fieldset className="grid gap-1.5">
        <legend className="font-display text-lg font-semibold">
          Notas <span className="font-sans text-sm font-normal text-muted-foreground">(opcional)</span>
        </legend>
        <Label htmlFor="notes" className="sr-only">
          Notas
        </Label>
        <Textarea id="notes" name="notes" rows={3} defaultValue={state?.values?.notes ?? initial?.notes ?? ""} placeholder="Lo que quieras recordar de este piso" />
      </fieldset>

      <div className="flex flex-col-reverse gap-2 border-t pt-6 sm:flex-row sm:justify-end">
        <Button asChild variant="outline" size="lg">
          <Link href={cancelHref}>Cancelar</Link>
        </Button>
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Guardando..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}
