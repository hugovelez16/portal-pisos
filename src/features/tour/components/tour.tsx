"use client";

import { X } from "lucide-react";
import { Dialog } from "radix-ui";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { stepAfter, stepBefore } from "@/domain/tour";
import { placeCard, type Rect } from "../placement";
import { screenLabel, type TourStep } from "../steps";

/** Medida de un paso: la pagina de destino tarda en pintarse y una medida vieja no vale para otro paso. */
type Measured = { stepId: string; rect: Rect };

const PAD = 6;

/** Primer elemento visible con ese `data-tour` (el menu lateral existe en dos copias, escritorio y movil). */
function findTarget(target: string): HTMLElement | null {
  const all = document.querySelectorAll<HTMLElement>(`[data-tour="${target}"]`);
  for (const el of all) if (el.getClientRects().length > 0) return el;
  return null;
}

/**
 * R-USR-67: tutorial guiado. Dialogo modal de Radix (foco atrapado, Esc cierra y el foco vuelve al
 * boton que lo abrio) con un recuadro que resalta el elemento del paso. Navega a la pagina de cada paso
 * (tambien hacia atras) y espera a que aparezca su elemento; si no existe, centra el dialogo.
 * `onStepChange` avisa de si el paso necesita el menu movil abierto; `onClose` se llama al terminar o
 * saltar (R-USR-66).
 */
export function Tour({
  open,
  steps,
  onClose,
  onStepChange,
}: {
  open: boolean;
  steps: TourStep[];
  onClose: () => void;
  onStepChange: (step: TourStep | null) => void;
}) {
  const [index, setIndex] = useState(0);
  const [measured, setMeasured] = useState<Measured | null>(null);
  const router = useRouter();
  const step = steps[Math.min(index, steps.length - 1)]!;
  const last = index === steps.length - 1;

  useEffect(() => {
    onStepChange(open ? step : null);
  }, [open, step, onStepChange]);

  // R-USR-67: el paso vive en una pagina; si el usuario esta en otra, se navega a ella.
  useEffect(() => {
    if (!open || !step.path) return;
    if (window.location.pathname + window.location.search !== step.path) router.push(step.path);
  }, [open, step, router]);

  useEffect(() => {
    if (!open || !step.target) return;
    const target = step.target;
    const stepId = step.id;
    let scrolled = false;
    function measure() {
      const el = findTarget(target);
      if (!el) {
        setMeasured((prev) => (prev === null ? prev : null));
        return;
      }
      if (!scrolled) {
        scrolled = true;
        el.scrollIntoView({ block: "center" });
      }
      const r = el.getBoundingClientRect();
      const rect = { top: r.top - PAD, left: r.left - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 };
      setMeasured((prev) =>
        prev && prev.stepId === stepId && prev.rect.top === rect.top && prev.rect.left === rect.left && prev.rect.width === rect.width && prev.rect.height === rect.height
          ? prev
          : { stepId, rect },
      );
    }
    // La pagina de destino y el menu movil tardan en pintarse: se mide de nuevo mientras el paso esta abierto.
    measure();
    const timer = setInterval(measure, 200);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      clearInterval(timer);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [open, step]);

  // Sin paso con elemento (o con el tutorial cerrado) no hay recuadro, aunque quede una medida vieja.
  const rect = open && step.target && measured?.stepId === step.id ? measured.rect : null;

  function close() {
    setIndex(0);
    onClose();
  }

  function next() {
    const to = stepAfter(index, steps.length);
    if (to === "done") close();
    else setIndex(to);
  }

  // Escritorio: el globo se coloca junto al elemento sin salirse de la pantalla. Movil: ocupa el borde
  // inferior, o el superior si el elemento esta en la mitad de abajo (el boton de ayuda, por ejemplo).
  const browser = open && typeof window !== "undefined";
  const place = browser ? placeCard(rect, window.innerWidth, window.innerHeight) : { left: 0, top: 0 };
  const cardStyle = { "--tour-left": `${place.left}px`, "--tour-top": `${place.top}px` } as React.CSSProperties;
  const mobileTop = browser && rect !== null && rect.top + rect.height / 2 > window.innerHeight / 2;
  const label = screenLabel(step.path);

  return (
    <Dialog.Root open={open} onOpenChange={(value) => (value ? undefined : close())}>
      <Dialog.Portal>
        {rect ? (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed z-[45] rounded-md ring-2 ring-primary shadow-[0_0_0_9999px_rgba(0,0,0,0.5)] transition-[top,left,width,height] duration-300 ease-out motion-reduce:transition-none"
            style={{ top: rect.top, left: rect.left, width: rect.width, height: rect.height }}
          />
        ) : (
          <Dialog.Overlay className="fixed inset-0 z-[45] bg-black/50" />
        )}
        <Dialog.Content
          style={cardStyle}
          data-tour-card
          className={`fixed inset-x-4 ${mobileTop ? "top-4" : "bottom-4"} z-50 flex flex-col gap-3 rounded-lg border border-border bg-card p-5 text-card-foreground shadow-xl md:inset-x-auto md:bottom-auto md:left-[var(--tour-left)] md:top-[var(--tour-top)] md:w-80 md:max-w-[calc(100vw-2rem)] md:transition-[left,top] md:duration-300 md:ease-out motion-reduce:transition-none`}
        >
          {label ? (
            <p data-tour-screen className="-mb-2 text-xs font-medium uppercase tracking-wide text-primary">
              {label}
            </p>
          ) : null}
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
              Paso {index + 1} de {steps.length}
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
