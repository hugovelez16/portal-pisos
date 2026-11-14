"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { disableModuleAction, enableModuleAction } from "../actions";
import type { CatalogCard } from "../queries";

/** R-MOD-06, R-MOD-09, R-MOD-10: tarjeta del catalogo con Activar o Desactivar y la etiqueta Beta. */
export function ModuleCard({ module }: { module: CatalogCard }) {
  const [pending, startTransition] = useTransition();

  function toggle() {
    // R-MOD-10: antes de desactivar, el aviso de que los datos se conservan.
    if (module.enabled && !window.confirm(`¿Desactivar ${module.name}? Tus datos del módulo se conservan y los recuperas al volver a activarlo.`)) {
      return;
    }
    startTransition(() => (module.enabled ? disableModuleAction(module.code) : enableModuleAction(module.code)));
  }

  return (
    <Card data-module={module.code} className="gap-4">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {module.name}
          {module.status === "beta" ? (
            <span className="rounded-full border border-border px-2 py-0.5 text-xs font-medium text-muted-foreground">Beta</span>
          ) : null}
        </CardTitle>
        <CardDescription>{module.description}</CardDescription>
      </CardHeader>
      <CardContent className="flex items-center justify-between gap-2">
        <span className="text-sm text-muted-foreground">{module.enabled ? "Activado" : "Desactivado"}</span>
        <Button type="button" variant={module.enabled ? "outline" : "default"} size="sm" disabled={pending} onClick={toggle}>
          {module.enabled ? "Desactivar" : "Activar"}
          <span className="sr-only"> {module.name}</span>
        </Button>
      </CardContent>
    </Card>
  );
}
