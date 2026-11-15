"use client";

import { Download, Trash2 } from "lucide-react";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { FormFeedback } from "@/components/ui/form-feedback";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { scheduleDeletionAction, type AccountState } from "../actions";

/**
 * R-USR-24, R-USR-40, R-USR-41, R-USR-44: borrar la cuenta escribiendo el email. El borrado se
 * programa a 30 dias; entrar antes lo cancela.
 */
export function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<AccountState, FormData>(scheduleDeletionAction, null);
  const error = state?.fieldErrors?.email;

  if (!open) {
    return (
      <div className="flex justify-end p-4 pt-0 sm:p-6 sm:pt-0">
        <Button type="button" variant="destructive" onClick={() => setOpen(true)}>
          <Trash2 /> Borrar cuenta
        </Button>
      </div>
    );
  }

  return (
    <form
      action={action}
      noValidate
      role="alertdialog"
      aria-labelledby="bo-t"
      aria-describedby="bo-d"
      className="grid gap-4 border-t border-border p-4 sm:p-6"
    >
      <div>
        <h3 id="bo-t" className="font-display text-lg font-semibold">¿Borrar tu cuenta?</h3>
        <div id="bo-d" className="mt-2 space-y-2 text-sm text-muted-foreground">
          <p>
            Dentro de 30 días borraremos la cuenta y todo lo que contiene: inmuebles, contratos, movimientos, contactos,
            inquilinos y categorías.
          </p>
          <p>Hasta entonces, si vuelves a entrar, se cancela. Pasado el plazo no se puede deshacer.</p>
          <p>Las copias de seguridad guardan los datos unas semanas más, hasta que se renuevan.</p>
        </div>
      </div>
      <a
        href="/ajustes/exportar"
        download
        className="inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
      >
        <Download className="size-4" /> Antes, descarga tus datos
      </a>
      <div className="grid gap-1.5 sm:max-w-sm">
        <Label htmlFor="bo-email">Escribe tu email para confirmar</Label>
        <Input
          id="bo-email"
          name="email"
          type="email"
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "email-error" : undefined}
        />
        {error ? <p id="email-error" className="text-sm text-destructive">{error}</p> : null}
      </div>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
        <Button type="submit" variant="destructive" disabled={pending}>
          <Trash2 /> Borrar mi cuenta
        </Button>
      </div>
      <FormFeedback state={state} />
    </form>
  );
}
