"use client";

import { useEffect } from "react";
import { reportClientError } from "@/lib/report-client-error";
import "./globals.css";

/** #211: error en el layout raiz. Sustituye al layout, por eso lleva su propio html y body. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    reportClientError(error);
  }, [error]);

  return (
    <html lang="es">
      <body className="min-h-dvh antialiased">
        <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
          <h1 className="text-xl font-semibold">Algo ha ido mal</h1>
          <p className="text-sm">Ha ocurrido un error inesperado. Ya lo hemos registrado. Puedes volver a intentarlo.</p>
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground"
          >
            Reintentar
          </button>
        </main>
      </body>
    </html>
  );
}
