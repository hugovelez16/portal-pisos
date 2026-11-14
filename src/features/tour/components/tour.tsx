"use client";

import { X } from "lucide-react";
import { Dialog } from "radix-ui";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { stepAfter, stepBefore } from "@/domain/tour";
import { TOUR_STEPS, type TourStep } from "../steps";

type Rect = { top: number; left: number; width: number; height: number };

const PAD = 6;

/** Primer elemento visible con ese `data-tour` (el menu lateral existe en dos copias, escritorio y movil). */
function findTarget(target: string): HTMLElement | null {
  const all = document.querySelectorAll<HTMLElement>(`[data-tour="${target}"]`);
  for (const el of all) if (el.getClientRects().length > 0) return el;
  return null;
}

/**
 * R-USR-67: tutorial guiado. Dialogo modal de Radix (foco atrapado, Esc cierra y el foco vuelve al
 * boton que lo abrio) con un recuadro que resalta el elemento del paso. `onStepChange` avisa de si el
 * paso necesita el menu movil abierto; `onClose` se llama al terminar o saltar (R-USR-66).
 */
export function Tour({
  open,
  onClose,
  onStepChange,
}: {
  open: boolean;
  onClose: () => void;
  onStepChange: (step: TourStep | null) => void;
}) {
  const [index, setIndex] = useState(0);
  const [measured, setMeasured] = useState<Rect | null>(null);
  const step = TOUR_STEPS[index]!;
  const last = index === TOUR_STEPS.length - 1;

  useEffect(() => {
    onStepChange(open ? step : null);
  }, [open, step, onStepChange]);

  useEffect(() => {
    if (!open || !step.target) return;
    const target = step.target;
    function measure() {
      const el = findTarget(target);
      if (!el) {
        setMeasured(null);
        return;
      }
      const r = el.getBoundingClientRect();
      setMeasured({ top: r.top - PAD, left: r.left - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 });
    }
    // El menu movil se abre tras avisar del paso: se mide de nuevo en el siguiente fotograma.
    const frame = requestAnimationFrame(() => {
      findTarget(target)?.scrollIntoView({ block: "nearest" });
      measure();
    });
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [open, step]);

  // Sin paso con elemento (o con el tutorial cerrado) no hay recuadro, aunque quede una medida vieja.
  const rect = open && step.target ? measured : null;

  function close() {
    setIndex(0);
    onClose();
  }

  function next() {
    const to = stepAfter(index, TOUR_STEPS.length);
    if (to === "done") close();
    else setIndex(to);
  }

  const cardStyle = rect
    ? ({ "--tour-left": `${Math.min(rect.left + rect.width + 16, 9999)}px`, "--tour-top": `${Math.max(16, Math.min(rect.top, window.innerHeight - 260))}px` } as React.CSSProperties)
    : ({ "--tour-left": "calc(50% - 10rem)", "--tour-top": "30%" } as React.CSSProperties);

  return (
    <Dialog.Root open={open} onOpenChange={(value) => (value ? undefined : close())}>
      <Dialog.Portal>
        {rect ? (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed z-[45] rounded-md ring-2 ring-primary shadow-[0_0_0_9999px_rgba(0,0,0,0.5)]"
            style={{ top: rect.top, left: rect.left, width: rect.width, height: rect.height }}
          />
        ) : (
          <Dialog.Overlay className="fixed inset-0 z-[45] bg-black/50" />
        )}
        <Dialog.Content
          style={cardStyle}
          data-tour-card
          className="fixed inset-x-4 bottom-4 z-50 flex flex-col gap-3 rounded-lg border border-border bg-card p-5 text-card-foreground shadow-xl md:inset-x-auto md:bottom-auto md:left-[var(--tour-left)] md:top-[var(--tour-top)] md:w-80 md:max-w-[calc(100vw-2rem)]"
        >
          <div className="flex items-start justify-between gap-2">
            <Dialog.Title className="font-display text-lg font-semibold">{step.title}</Dialog.Title>
            <Dialog.Close asChild>
              <Button variant="ghost" size="icon" aria-label="Cerrar tutorial" className="-mt-2 -mr-2">
                <X aria-hidden="true" />
              </Button>
            </Dialog.Close>
          </div>
          <Dialog.Description className="text-sm text-muted-foreground">{step.body}</Dialog.Description>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">
              Paso {index + 1} de {TOUR_STEPS.length}
            </span>
            <div className="flex gap-2">
              {last ? null : (
                <Button variant="ghost" size="sm" onClick={close}>
                  Saltar
                </Button>
              )}
              {index > 0 ? (
                <Button variant="outline" size="sm" onClick={() => setIndex(stepBefore(index))}>
                  Anterior
                </Button>
              ) : null}
              <Button size="sm" onClick={next}>
                {last ? "Terminar" : "Siguiente"}
              </Button>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
