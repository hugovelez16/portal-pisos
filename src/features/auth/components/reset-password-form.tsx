"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { FormFeedback } from "@/components/ui/form-feedback";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PASSWORD_MIN_LENGTH } from "@/domain/password";
import { resetPasswordAction } from "../actions";

/** R-USR-38, R-USR-58: contraseña nueva desde el enlace; al guardar se vuelve al login con aviso. */
export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [linkFailed, setLinkFailed] = useState(false);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const data = new FormData(event.currentTarget);
    setPending(true);
    const result = await resetPasswordAction({
      token,
      password: String(data.get("password") ?? ""),
      confirm: String(data.get("confirm") ?? ""),
    });
    setPending(false);
    if (result.status === "done") {
      router.push("/login?recuperada=1");
      return;
    }
    if (result.status === "link") {
      setLinkFailed(true);
      return;
    }
    if (result.status === "limit") {
      setError("Demasiados intentos desde tu conexión. Espera un rato y vuelve a intentarlo.");
      return;
    }
    setError(result.message);
  }

  // Un objeto nuevo por error, para que el aviso salte aunque el texto se repita.
  const failure = useMemo(() => (error ? { message: error } : null), [error]);

  if (linkFailed) {
    // R-USR-57: el enlace dejo de servir mientras se escribia la contraseña.
    return (
      <div className="flex flex-col gap-4">
        <p role="alert" className="text-sm text-destructive">
          El enlace ya no sirve: caducó o ya se usó. Pide uno nuevo.
        </p>
        <Link href="/recuperar" className="text-center text-sm text-foreground underline underline-offset-4">
          Pedir otro enlace
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="password">Contraseña nueva</Label>
        <Input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="new-password"
          aria-invalid={error ? true : undefined}
          aria-describedby="password-help"
        />
        <p id="password-help" className="text-xs text-muted-foreground">
          Al menos {PASSWORD_MIN_LENGTH} caracteres.
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="confirm">Repite la contraseña</Label>
        <Input id="confirm" name="confirm" type="password" required autoComplete="new-password" />
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Guardando..." : "Guardar contraseña"}
      </Button>
      <FormFeedback state={failure} />
    </form>
  );
}
