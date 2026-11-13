"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requestPasswordResetAction, type RequestResetState } from "../actions";

const LIMIT_MESSAGE = "Has pedido demasiados enlaces. Espera un minuto o, si ya hiciste 5, una hora, y vuelve a probar.";

/** R-USR-54, R-USR-55: pide el enlace; la respuesta es la misma exista o no la cuenta. */
export function ForgotPasswordForm() {
  const [state, setState] = useState<RequestResetState | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email") ?? "");
    setPending(true);
    const result = await requestPasswordResetAction({ email });
    setPending(false);
    setState(result);
    if (result.status === "sent") setSentTo(email.trim().toLowerCase());
  }

  if (state?.status === "sent") {
    return (
      <div className="flex flex-col gap-4">
        <p role="status" className="rounded-md bg-success/10 p-3 text-sm text-success">
          Si hay una cuenta con <strong className="font-medium">{sentTo}</strong>, te llegará un enlace para cambiar la
          contraseña. Dura 1 hora y solo sirve una vez.
        </p>
        <Link href="/login" className="text-center text-sm text-foreground underline underline-offset-4">
          Volver a entrar
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">Correo electrónico</Label>
        <Input id="email" name="email" type="email" required autoComplete="email" placeholder="ana@ejemplo.es" />
      </div>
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
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Enviando..." : "Enviar el enlace"}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        ¿Te acordaste?{" "}
        <Link href="/login" className="text-foreground underline underline-offset-4">
          Vuelve a entrar
        </Link>
      </p>
    </form>
  );
}
