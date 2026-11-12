"use client";

import { CircleCheck } from "lucide-react";
import { useEffect } from "react";

/**
 * R-USR-41: aviso de que el inicio de sesion cancelo el borrado programado. La cookie que lo activa
 * es de un solo uso: se borra al mostrarlo.
 */
export function DeletionCancelledNotice({ cookieName }: { cookieName: string }) {
  useEffect(() => {
    document.cookie = `${cookieName}=; Max-Age=0; Path=/; SameSite=Lax`;
  }, [cookieName]);

  return (
    <div role="status" className="flex items-start gap-3 rounded-lg border border-border bg-card px-4 py-3 text-sm">
      <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" />
      <div>
        <p className="font-medium">Has cancelado el borrado de tu cuenta</p>
        <p className="mt-0.5 text-muted-foreground">Todo sigue como lo dejaste.</p>
      </div>
    </div>
  );
}
