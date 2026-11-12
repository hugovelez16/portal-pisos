"use client";

import { Trash2 } from "lucide-react";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { deleteContactAction, type ContactFormState } from "../actions";

export function DeleteContactButton({ id, name, propertyCount }: { id: string; name: string; propertyCount: number }) {
  const [state, action, pending] = useActionState<ContactFormState>(deleteContactAction.bind(null, id), null);
  return (
    <div className="flex flex-col gap-2">
      <form
        action={action}
        onSubmit={(event) => {
          // R-CON-18: se borra siempre, con sus vinculos.
          const links = propertyCount > 0 ? ` Se quitará de ${propertyCount === 1 ? "1 inmueble" : `${propertyCount} inmuebles`}.` : "";
          if (!window.confirm(`¿Borrar a ${name}?${links}`)) event.preventDefault();
        }}
      >
        <Button type="submit" variant="outline" size="sm" disabled={pending}>
          <Trash2 /> Borrar contacto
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
