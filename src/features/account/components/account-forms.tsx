"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldRow, fieldDescribedBy } from "@/components/ui/field";
import { FormFeedback } from "@/components/ui/form-feedback";
import { Input } from "@/components/ui/input";
import { updateNoticeDaysAction, updateProfileAction, type AccountState } from "../actions";

function Saved({ state }: { state: AccountState }) {
  return state?.ok && !state.fieldErrors ? <p role="status" className="text-sm text-muted-foreground">Guardado</p> : null;
}

export function ProfileForm({ name, email }: { name: string; email: string }) {
  const [state, action, pending] = useActionState<AccountState, FormData>(updateProfileAction, null);
  const error = state?.fieldErrors?.name;
  const emailHint = "Es tu usuario para entrar; no se cambia desde aquí.";
  return (
    <form action={action} noValidate className="grid gap-4 p-4 sm:p-6">
      <FieldRow>
        <Field id="p-nombre" label="Nombre" error={error}>
          <Input id="p-nombre" name="name" defaultValue={name} aria-invalid={error ? true : undefined} aria-describedby={fieldDescribedBy("p-nombre", { error })} />
        </Field>
        <Field id="p-email" label="Email" hint={emailHint}>
          <Input id="p-email" type="email" value={email} disabled readOnly aria-describedby={fieldDescribedBy("p-email", { hint: emailHint })} />
        </Field>
      </FieldRow>
      <div className="flex items-center justify-end gap-4">
        <Saved state={state} />
        <Button type="submit" disabled={pending}>Guardar</Button>
      </div>
      <FormFeedback state={state} />
    </form>
  );
}

export function NoticeDaysForm({ days }: { days: number }) {
  const [state, action, pending] = useActionState<AccountState, FormData>(updateNoticeDaysAction, null);
  const error = state?.fieldErrors?.expiryNoticeDays;
  const hint = "Entre 7 y 180 días. Por defecto, 60. Vale para alquileres y servicios.";
  return (
    <form action={action} noValidate className="grid gap-4 p-4 sm:p-6">
      <Field id="v-dias" label="Avisarme con" hint={hint} error={error} className="sm:max-w-xs">
        <div className="flex items-center gap-2">
          <Input
            id="v-dias"
            name="expiryNoticeDays"
            type="number"
            inputMode="numeric"
            min={7}
            max={180}
            step={1}
            defaultValue={days}
            className="w-24"
            aria-invalid={error ? true : undefined}
            aria-describedby={fieldDescribedBy("v-dias", { error, hint })}
          />
          <span className="text-sm text-muted-foreground">días de antelación</span>
        </div>
      </Field>
      <div className="flex items-center justify-end gap-4">
        <Saved state={state} />
        <Button type="submit" disabled={pending}>Guardar</Button>
      </div>
      <FormFeedback state={state} />
    </form>
  );
}
