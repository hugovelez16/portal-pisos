"use client";

import { Ban, ShieldCheck, Trash2 } from "lucide-react";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { banAccountAction, deleteAccountAction, unbanAccountAction, type AdminActionState } from "../actions";

type Props = { id: string; email: string; banned: boolean };

/** R-USR-19, R-USR-39, R-USR-43: bloquear con motivo, desbloquear y eliminar con confirmacion. */
export function AccountActions({ id, email, banned }: Props) {
  const [askReason, setAskReason] = useState(false);
  const [banState, ban, banning] = useActionState<AdminActionState, FormData>(banAccountAction.bind(null, id), null);
  const [unbanState, unban, unbanning] = useActionState<AdminActionState>(() => unbanAccountAction(id), null);
  const [deleteState, remove, deleting] = useActionState<AdminActionState>(() => deleteAccountAction(id), null);
  const message = banState?.message ?? unbanState?.message ?? deleteState?.message;

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-wrap justify-end gap-2">
        {banned ? (
          <form action={unban}>
            <Button type="submit" variant="outline" size="sm" disabled={unbanning}>
              <ShieldCheck /> Desbloquear
              <span className="sr-only"> a {email}</span>
            </Button>
          </form>
        ) : (
          <Button type="button" variant="outline" size="sm" onClick={() => setAskReason((value) => !value)}>
            <Ban /> Bloquear
            <span className="sr-only"> a {email}</span>
          </Button>
        )}
        <form
          action={remove}
          onSubmit={(event) => {
            if (!window.confirm(`¿Eliminar la cuenta de ${email}? Se borran todos sus datos y no se puede deshacer.`)) {
              event.preventDefault();
            }
          }}
        >
          <Button type="submit" variant="outline" size="sm" disabled={deleting}>
            <Trash2 /> Eliminar
            <span className="sr-only"> a {email}</span>
          </Button>
        </form>
      </div>
      {askReason && !banned ? (
        <form action={ban} className="flex w-full max-w-xs flex-col gap-2 text-left">
          <Label htmlFor={`motivo-${id}`}>Motivo del bloqueo</Label>
          <Input id={`motivo-${id}`} name="reason" required />
          <Button type="submit" size="sm" disabled={banning}>
            Confirmar bloqueo
          </Button>
        </form>
      ) : null}
      {message ? (
        <p role="alert" className="rounded-md bg-destructive/10 p-2 text-xs text-destructive">
          {message}
        </p>
      ) : null}
    </div>
  );
}
