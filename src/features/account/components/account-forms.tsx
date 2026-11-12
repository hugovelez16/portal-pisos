"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateNoticeDaysAction, updateProfileAction, type AccountState } from "../actions";

function Feedback({ state, field }: { state: AccountState; field: "name" | "expiryNoticeDays" }) {
  const message = state?.fieldErrors?.[field];
  if (message) return <p id={`${field}-error`} className="text-sm text-destructive">{message}</p>;
  return state?.ok ? <p role="status" className="text-sm text-muted-foreground">Guardado</p> : null;
}

export function ProfileForm({ name, email }: { name: string; email: string }) {
  const [state, action, pending] = useActionState<AccountState, FormData>(updateProfileAction, null);
  const error = state?.fieldErrors?.name;
  return (
    <form action={action} noValidate className="grid gap-4 p-4 sm:grid-cols-2 sm:p-6">
      <div className="grid gap-1.5">
        <Label htmlFor="p-nombre">Nombre</Label>
        <Input id="p-nombre" name="name" defaultValue={name} aria-invalid={error ? true : undefined} aria-describedby={error ? "name-error" : undefined} />
        <Feedback state={state} field="name" />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="p-email">Email</Label>
        <Input id="p-email" type="email" value={email} disabled readOnly aria-describedby="p-email-h" />
        <p id="p-email-h" className="text-xs text-muted-foreground">Es tu usuario para entrar; no se cambia desde aquí.</p>
      </div>
      <div className="flex justify-end sm:col-span-2">
        <Button type="submit" disabled={pending}>Guardar</Button>
      </div>
    </form>
  );
}

export function NoticeDaysForm({ days }: { days: number }) {
  const [state, action, pending] = useActionState<AccountState, FormData>(updateNoticeDaysAction, null);
  const error = state?.fieldErrors?.expiryNoticeDays;
  return (
    <form action={action} noValidate className="grid gap-4 p-4 sm:p-6">
      <div className="grid gap-1.5 sm:max-w-xs">
        <Label htmlFor="v-dias">Avisarme con</Label>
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
            aria-describedby={error ? "expiryNoticeDays-error" : "v-dias-h"}
          />
          <span className="text-sm text-muted-foreground">días de antelación</span>
        </div>
        <p id="v-dias-h" className="text-xs text-muted-foreground">Entre 7 y 180 días. Por defecto, 60. Vale para alquileres y servicios.</p>
        <Feedback state={state} field="expiryNoticeDays" />
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>Guardar</Button>
      </div>
    </form>
  );
}
