"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";
import { ResendVerification } from "./resend-verification";

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setUnverifiedEmail(null);
    setPending(true);
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") ?? "");
    const { error: signInError } = await authClient.signIn.email({
      email,
      password: String(data.get("password") ?? ""),
    });
    setPending(false);
    if (signInError) {
      // R-USR-08: el mismo mensaje si el email no existe o la contraseña no coincide.
      // R-USR-21: una cuenta bloqueada no entra (el plugin admin responde 403 BANNED_USER).
      if (signInError.code === "BANNED_USER") {
        setError("Tu cuenta está bloqueada");
        return;
      }
      if (signInError.status === 403) {
        // R-USR-05, R-USR-49: login sin verificar, con botón de reenviar.
        setError("Verifica tu correo antes de entrar");
        setUnverifiedEmail(email);
        return;
      }
      setError("Correo o contraseña incorrectos");
      return;
    }
    router.push("/panel");
    router.refresh();
  }

  return (
    <>
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">Correo electrónico</Label>
          <Input id="email" name="email" type="email" required autoComplete="email" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="password">Contraseña</Label>
          <Input id="password" name="password" type="password" required autoComplete="current-password" />
          <Link href="/recuperar" className="text-sm text-muted-foreground underline underline-offset-4">
            He olvidado mi contraseña
          </Link>
        </div>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Entrando..." : "Entrar"}
        </Button>
        <p className="text-center text-sm text-muted-foreground">
          ¿No tienes cuenta?{" "}
          <Link href="/registro" className="text-foreground underline underline-offset-4">
            Crear cuenta
          </Link>
        </p>
      </form>
      {/* Fuera del formulario de login: un form anidado enviaría el login. */}
      {unverifiedEmail ? <ResendVerification email={unverifiedEmail} /> : null}
    </>
  );
}
