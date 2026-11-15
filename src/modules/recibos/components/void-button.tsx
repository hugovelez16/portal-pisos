"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { voidReceiptAction } from "../actions";

/** R-RCB-25: Anular pide confirmacion. */
export function VoidButton({ id }: { id: string }) {
  const [, action, pending] = useActionState<null>(async () => {
    await voidReceiptAction(id);
    return null;
  }, null);
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!window.confirm("¿Anular este recibo? Conserva su número y se marca como anulado.")) event.preventDefault();
      }}
    >
      <Button type="submit" variant="outline" disabled={pending}>Anular</Button>
    </form>
  );
}
