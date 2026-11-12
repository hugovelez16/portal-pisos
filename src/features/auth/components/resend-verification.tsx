"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { resendVerificationAction, type ResendState } from "../actions";

const LIMIT_MESSAGE =
  "Has pedido demasiados reenvíos. Espera un minuto o, si ya hiciste 5, una hora, y vuelve a probar.";
const SENT_MESSAGE =
  "Si hay una cuenta pendiente de verificar con ese correo, le hemos enviado un enlace nuevo. Los enlaces anteriores ya no sirven.";

/** R-USR-49: botón de reenvío. Sin `email`, pide el correo (enlace caducado o ya usado). */
export function ResendVerification({ email, variant = "secondary" }: { email?: string; variant?: "default" | "secondary" }) {
  const [state, setState] = useState<ResendState | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const typed = new FormData(event.currentTarget).get("resend-email");
    setPending(true);
    setState(await resendVerificationAction({ email: email ?? String(typed ?? "") }));
    setPending(false);
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      {email === undefined ? (
        <div className="flex flex-col gap-2">
          <Label htmlFor="resend-email">Correo electrónico</Label>
          <Input id="resend-email" name="resend-email" type="email" required autoComplete="email" />
        </div>
      ) : null}
      {state?.status === "sent" ? (
        <p role="status" className="rounded-md bg-success/10 p-3 text-sm text-success">
          {SENT_MESSAGE}
        </p>
      ) : null}
      {state?.status === "limit" ? (
        <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {LIMIT_MESSAGE}
        </p>
      ) : null}
      {state?.status === "invalid" ? (
        <p role="alert" className="text-sm text-destructive">
          {state.message}
        </p>
      ) : null}
      <Button type="submit" variant={variant} disabled={pending}>
        {pending ? "Reenviando..." : "Reenviar email"}
      </Button>
    </form>
  );
}
