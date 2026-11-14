"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldRow } from "@/components/ui/field";
import { FormFeedback } from "@/components/ui/form-feedback";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { ContactFormState } from "../actions";

export type ContactFormValues = { name: string; roleId: string; phone: string; email: string; notes: string };

export const EMPTY_CONTACT: ContactFormValues = { name: "", roleId: "", phone: "", email: "", notes: "" };

export type RoleOption = { id: string; name: string; archived: boolean };

type Props = {
  action: (state: ContactFormState, formData: FormData) => Promise<ContactFormState>;
  initial: ContactFormValues;
  baseRoles: RoleOption[];
  ownRoles: RoleOption[];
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

export function ContactForm({ action, initial, baseRoles, ownRoles, submitLabel, cancelHref }: Props) {
  const [state, formAction, pending] = useActionState(action, null);
  const errors = state?.fieldErrors ?? {};
  const values = { ...initial, ...(state?.values ?? {}) };
  const errorCount = Object.keys(errors).length;
  // React reinicia el formulario tras cada action; remontar el select hace que tome lo escrito.
  const stateKey = state?.values ? Object.values(state.values).join("|") : "init";
  const text = (name: "name" | "phone" | "email", label: string, extra: React.ComponentProps<"input"> = {}) => (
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
        {text("name", "Nombre", { placeholder: "Juan Fontanero" })}
        <Field id="roleId" label="Rol u oficio" optional error={errors.roleId}>
          <Select
            key={stateKey}
            id="roleId"
            name="roleId"
            defaultValue={values.roleId}
            options={[
              { value: "", label: "Sin rol" },
              ...baseRoles.map((role) => ({ value: role.id, label: role.name })),
              ...ownRoles.map((role) => ({ value: role.id, label: role.archived ? `${role.name} (archivado)` : role.name })),
            ]}
            aria-invalid={errors.roleId ? true : undefined}
            aria-describedby={errors.roleId ? "roleId-error" : undefined}
          />
          <Link href="/contactos/roles" className="text-xs text-muted-foreground underline-offset-4 hover:underline">
            Gestionar mis roles
          </Link>
        </Field>
      </FieldRow>

      <fieldset className="grid items-start gap-4 sm:grid-cols-2">
        <legend className="mb-2 text-sm text-muted-foreground">Cómo contactarle (al menos uno). Es tu agenda: no le escribimos ni le llamamos.</legend>
        {text("phone", "Teléfono", { type: "tel", placeholder: "+34 600 123 456" })}
        {text("email", "Email", { type: "email", placeholder: "juan@ejemplo.es" })}
        <Err id="contact-error" message={errors.contact} />
      </fieldset>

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
