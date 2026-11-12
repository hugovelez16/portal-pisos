"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
    <div className="grid content-start gap-1.5">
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

      <div className="grid gap-4 sm:grid-cols-2">
        {text("name", "Nombre", { placeholder: "Juan Fontanero" })}
        <div className="grid content-start gap-1.5">
          <Label htmlFor="roleId">
            Rol u oficio <span className="font-normal text-muted-foreground">(opcional)</span>
          </Label>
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
          <Err id="roleId-error" message={errors.roleId} />
          <Link href="/contactos/roles" className="text-xs text-muted-foreground underline-offset-4 hover:underline">
            Gestionar mis roles
          </Link>
        </div>
      </div>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 text-sm text-muted-foreground">Cómo contactarle (al menos uno). Es tu agenda: no le escribimos ni le llamamos.</legend>
        {text("phone", "Teléfono", { type: "tel", placeholder: "+34 600 123 456" })}
        {text("email", "Email", { type: "email", placeholder: "juan@ejemplo.es" })}
        <Err id="contact-error" message={errors.contact} />
      </fieldset>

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
