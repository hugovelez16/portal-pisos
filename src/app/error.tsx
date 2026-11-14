"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { reportClientError } from "@/lib/report-client-error";

/** #211: pantalla de error de una ruta. Envia la excepcion a PostHog y deja reintentar. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    reportClientError(error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-xl font-semibold">Algo ha ido mal</h1>
      <p className="text-sm text-muted-foreground">
        Ha ocurrido un error inesperado. Ya lo hemos registrado. Puedes volver a intentarlo.
      </p>
      <Button onClick={reset}>Reintentar</Button>
    </main>
  );
}
