"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addPasswordAction, changePasswordAction, type PasswordState } from "../password-actions";

type Field = "current" | "password" | "confirm";

function PasswordField({ id, name, label, hint, state, autoComplete }: {
  id: string;
  name: Field;
  label: string;
  hint?: string;
  state: PasswordState;
  autoComplete: string;
}) {
  const error = state?.fieldErrors?.[name];
  const describedBy = error ? `${id}-error` : hint ? `${id}-h` : undefined;
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} name={name} type="password" autoComplete={autoComplete} aria-invalid={error ? true : undefined} aria-describedby={describedBy} />
      {hint && !error ? <p id={`${id}-h`} className="text-xs text-muted-foreground">{hint}</p> : null}
      {error ? <p id={`${id}-error`} className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}

function Footer({ state, pending, done, label }: { state: PasswordState; pending: boolean; done: string; label: string }) {
  return (
    <div className="flex items-center justify-end gap-4 sm:col-span-2">
      {state?.formError ? <p role="alert" className="text-sm text-destructive">{state.formError}</p> : null}
      {state?.ok ? <p role="status" className="text-sm text-muted-foreground">{done}</p> : null}
      <Button type="submit" disabled={pending}>{label}</Button>
    </div>
  );
}

const MIN_HINT = "Al menos 10 caracteres.";

/** R-USR-61, R-USR-62: cambiar la contraseña pidiendo la actual. */
export function ChangePasswordForm() {
  const [state, action, pending] = useActionState<PasswordState, FormData>(changePasswordAction, null);
  return (
    <form key={state?.ok ? "ok" : "form"} action={action} noValidate className="grid gap-4 p-4 sm:grid-cols-2 sm:p-6">
      <div className="sm:col-span-2 sm:max-w-sm">
        <PasswordField id="a-actual" name="current" label="Contraseña actual" state={state} autoComplete="current-password" />
      </div>
      <PasswordField id="a-nueva" name="password" label="Contraseña nueva" hint={MIN_HINT} state={state} autoComplete="new-password" />
      <PasswordField id="a-repite" name="confirm" label="Repite la contraseña nueva" state={state} autoComplete="new-password" />
      <Footer state={state} pending={pending} done="Contraseña cambiada. Las demás sesiones se han cerrado." label="Cambiar contraseña" />
    </form>
  );
}

/** R-USR-63: una cuenta de Google añade una contraseña, sin pedir la actual. */
export function AddPasswordForm() {
  const [state, action, pending] = useActionState<PasswordState, FormData>(addPasswordAction, null);
  return (
    <form action={action} noValidate className="grid gap-4 p-4 sm:grid-cols-2 sm:p-6">
      <PasswordField id="a-nueva" name="password" label="Contraseña" hint={MIN_HINT} state={state} autoComplete="new-password" />
      <PasswordField id="a-repite" name="confirm" label="Repite la contraseña" state={state} autoComplete="new-password" />
      <Footer state={state} pending={pending} done="Contraseña añadida." label="Añadir contraseña" />
    </form>
  );
}
