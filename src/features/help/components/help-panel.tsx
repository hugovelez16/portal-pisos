"use client";

import { CircleHelp, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { sectionFromPath } from "@/domain/feedback";
import { FeedbackForm } from "@/features/feedback/components/feedback-form";
import { getHelpContent } from "../content";

/**
 * Boton fijo de ayuda y panel lateral con las secciones y las definiciones de la pagina, y al final un
 * formulario para preguntar al admin (R-COM-01, R-COM-12). Radix devuelve el foco al boton al cerrar.
 */
export function HelpPanel({ pathname, email }: { pathname: string; email: string }) {
  const [asking, setAsking] = useState(false);
  const help = getHelpContent(pathname);
  if (!help) return null;

  return (
    <Dialog.Root key={help.id} onOpenChange={(open) => (open ? undefined : setAsking(false))}>
      <Dialog.Trigger asChild>
        <Button
          variant="outline"
          size="icon"
          aria-label="Ayuda de esta página"
          data-tour="ayuda"
          className="fixed right-4 bottom-4 z-30 rounded-full bg-card shadow-md"
        >
          <CircleHelp aria-hidden="true" />
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40" />
        <Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-full max-w-sm flex-col gap-4 overflow-y-auto border-l border-border bg-card p-5 text-card-foreground shadow-xl">
          <div className="flex items-start justify-between gap-2">
            <Dialog.Title className="font-display text-xl font-semibold">Ayuda: {help.title}</Dialog.Title>
            <Dialog.Close asChild>
              <Button variant="ghost" size="icon" aria-label="Cerrar ayuda">
                <X aria-hidden="true" />
              </Button>
            </Dialog.Close>
          </div>
          <Dialog.Description className="text-sm text-muted-foreground">
            Qué es cada apartado de esta página y qué hace.
          </Dialog.Description>
          <dl className="grid gap-4">
            {help.sections.map((s) => (
              <div key={s.heading} className="grid gap-1">
                <dt className="text-sm font-semibold">{s.heading}</dt>
                <dd className="text-sm text-muted-foreground">{s.body}</dd>
              </div>
            ))}
          </dl>
          <section aria-labelledby="ayuda-definiciones" className="grid gap-3 border-t border-border pt-4">
            <h3 id="ayuda-definiciones" className="text-sm font-semibold">Definiciones</h3>
            <dl className="grid gap-3">
              {help.definitions.map((d) => (
                <div key={d.term} className="grid gap-0.5">
                  <dt className="text-sm font-medium">{d.term}</dt>
                  <dd className="text-sm text-muted-foreground">{d.meaning}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section aria-label="Preguntas" className="grid gap-3 border-t border-border pt-4">
            {asking ? (
              <FeedbackForm defaultSection={sectionFromPath(pathname)} path={pathname} email={email} fixedKind="question" />
            ) : (
              <Button type="button" variant="outline" onClick={() => setAsking(true)}>
                ¿Tienes dudas? Pregúntanos
              </Button>
            )}
          </section>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
