"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PASSWORD_MIN_LENGTH } from "@/domain/password";
import { authClient } from "@/lib/auth-client";
import { track } from "@/lib/track";
import { signUpSchema } from "../schema";
import { ResendVerification } from "./resend-verification";

export function SignUpForm() {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const data = new FormData(event.currentTarget);
    const parsed = signUpSchema.safeParse({
      name: data.get("name") ?? "",
      email: data.get("email") ?? "",
      password: data.get("password") ?? "",
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Datos no válidos");
      return;
    }
    setPending(true);
    const { error: signUpError } = await authClient.signUp.email({ ...parsed.data, callbackURL: "/panel" });
    setPending(false);
    if (signUpError) {
      setError("No se pudo crear la cuenta. Revisa los datos e inténtalo de nuevo");
      return;
    }
    track("account_created", { method: "email" });
    setSentTo(parsed.data.email);
  }

  if (sentTo) {
    return (
      <div className="flex flex-col gap-4">
        <p role="status" className="text-sm">
          Cuenta creada. Te hemos enviado un correo para verificarla; hasta entonces no podrás entrar.
        </p>
        {/* R-USR-49: reenvío desde la pantalla "Enviado". */}
        <ResendVerification email={sentTo} />
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Nombre</Label>
        <Input id="name" name="name" required autoComplete="name" />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">Correo electrónico</Label>
        <Input id="email" name="email" type="email" required autoComplete="email" />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="password">Contraseña</Label>
        <Input id="password" name="password" type="password" required autoComplete="new-password" />
        <p className="text-xs text-muted-foreground">Mínimo {PASSWORD_MIN_LENGTH} caracteres.</p>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Creando cuenta..." : "Crear cuenta"}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        ¿Ya tienes cuenta?{" "}
        <Link href="/login" className="text-foreground underline underline-offset-4">
          Iniciar sesión
        </Link>
      </p>
    </form>
  );
}
