"use client";

import { Trash2 } from "lucide-react";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { deleteTransactionAction, type TransactionFormState } from "../actions";

export function DeleteTransactionButton({ id }: { id: string }) {
  const [state, remove, pending] = useActionState<TransactionFormState>(deleteTransactionAction.bind(null, id), null);
  return (
    <div className="grid gap-2">
      <form
        action={remove}
        onSubmit={(event) => {
          if (!window.confirm("¿Borrar este movimiento? No se puede deshacer.")) event.preventDefault();
        }}
      >
        <Button type="submit" variant="outline" size="sm" disabled={pending}>
          <Trash2 /> Borrar
        </Button>
      </form>
      {state?.message ? (
        <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {state.message}
        </p>
      ) : null}
    </div>
  );
}
