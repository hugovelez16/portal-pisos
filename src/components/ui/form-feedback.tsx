"use client";

import { useEffect, useRef, useState } from "react";
import { describeFailure, focusFirstInvalid } from "@/lib/form-feedback";

const NOTICE_MS = 5000;

/**
 * Se coloca dentro de un `<form>`. Cada vez que `state` trae un fallo, lleva el foco al primer
 * campo con `aria-invalid="true"` y muestra un aviso breve que se cierra solo. Con un error
 * general (sin campo) solo sale el aviso con el mensaje.
 */
export function FormFeedback({ state }: { state: unknown }) {
  const anchor = useRef<HTMLSpanElement>(null);
  const [seen, setSeen] = useState<unknown>(state);
  const [notice, setNotice] = useState<string | null>(null);

  // Estado nuevo con fallo: aviso nuevo (se ajusta durante el render, como en feedback-form).
  if (state !== seen) {
    setSeen(state);
    setNotice(describeFailure(state)?.message ?? null);
  }

  useEffect(() => {
    if (!describeFailure(state)?.focus) return;
    const form = anchor.current?.closest("form");
    if (!form) return;
    focusFirstInvalid(form, window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, [state]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice, seen]);

  return (
    <>
      <span ref={anchor} hidden />
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-center">
        {notice ? (
          <p className="pointer-events-auto rounded-md bg-foreground px-4 py-2 text-sm text-background shadow-lg">{notice}</p>
        ) : null}
      </div>
    </>
  );
}
