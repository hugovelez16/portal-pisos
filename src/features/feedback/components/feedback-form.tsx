"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { FormFeedback } from "@/components/ui/form-feedback";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { FEEDBACK_MAX_LENGTH, FEEDBACK_SECTIONS, type FeedbackKind, type FeedbackSection } from "@/domain/feedback";
import { FEEDBACK_SECTION_LABELS } from "@/lib/labels";
import { submitFeedbackAction, type FeedbackState } from "../actions";

const KIND_CHOICE_LABELS: Record<FeedbackKind, string> = {
  bug: "Un fallo",
  improvement: "Una mejora",
  question: "Una pregunta",
};

const MESSAGE_LABELS: Record<FeedbackKind, string> = {
  bug: "Qué ha pasado",
  improvement: "Qué propones",
  question: "Qué quieres preguntar",
};

/**
 * R-COM-02, R-COM-05: la seccion solo se pide en un fallo y viene marcada segun la ruta de origen.
 * R-COM-12: con una pregunta se avisa de que la respuesta llega al email de la cuenta. Con `fixedKind`
 * el tipo no se elige (el panel de ayuda solo envia preguntas).
 */
export function FeedbackForm({
  defaultSection,
  path,
  email,
  fixedKind,
}: {
  defaultSection: FeedbackSection;
  path: string;
  email: string;
  fixedKind?: FeedbackKind;
}) {
  const [state, action, pending] = useActionState<FeedbackState, FormData>(submitFeedbackAction, null);
  const [chosenKind, setKind] = useState<FeedbackKind>("bug");
  const kind = fixedKind ?? chosenKind;
  const formRef = useRef<HTMLFormElement>(null);
  // El desplegable guarda su valor en estado: remontarlo tras enviar lo devuelve a la seccion de origen.
  const [resetKey, setResetKey] = useState(0);
  const [seen, setSeen] = useState(state);
  // El aviso de envio usa el tipo que se envio, aunque el usuario cambie el tipo despues.
  const [sentKind, setSentKind] = useState<FeedbackKind>(kind);
  if (state !== seen) {
    setSeen(state);
    if (state?.ok) {
      setResetKey((k) => k + 1);
      setSentKind(kind);
    }
  }

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  const errors = state?.fieldErrors;
  return (
    <form ref={formRef} action={action} noValidate className="grid gap-5 rounded-xl border border-border bg-card p-4 text-card-foreground sm:p-6">
      <input type="hidden" name="path" value={path} />

      {fixedKind ? <input type="hidden" name="kind" value={fixedKind} /> : null}
      {fixedKind ? null : (
      <fieldset className="grid gap-2">
        <legend className="text-sm font-medium">¿Qué quieres contarnos?</legend>
        <div className="flex flex-wrap gap-4">
          {(["bug", "improvement", "question"] as const).map((value) => (
            <label key={value} className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name="kind"
                value={value}
                checked={kind === value}
                onChange={() => setKind(value)}
                className="size-4 accent-primary"
              />
              {KIND_CHOICE_LABELS[value]}
            </label>
          ))}
        </div>
        {errors?.kind ? <p className="text-sm text-destructive">{errors.kind}</p> : null}
      </fieldset>
      )}

      {kind === "bug" ? (
        <div className="grid content-start gap-1.5 sm:max-w-sm">
          <Label htmlFor="fb-section">Sección donde ocurrió</Label>
          <Select
            key={resetKey}
            id="fb-section"
            name="section"
            defaultValue={defaultSection}
            options={FEEDBACK_SECTIONS.map((section) => ({ value: section, label: FEEDBACK_SECTION_LABELS[section] }))}
            aria-invalid={errors?.section ? true : undefined}
            aria-describedby={errors?.section ? "fb-section-error" : undefined}
          />
          {errors?.section ? <p id="fb-section-error" className="text-sm text-destructive">{errors.section}</p> : null}
        </div>
      ) : null}

      <div className="grid gap-1.5">
        <Label htmlFor="fb-message">{MESSAGE_LABELS[kind]}</Label>
        <Textarea
          id="fb-message"
          name="message"
          rows={6}
          maxLength={FEEDBACK_MAX_LENGTH}
          aria-invalid={errors?.message ? true : undefined}
          aria-describedby={errors?.message ? "fb-message-error" : "fb-message-hint"}
        />
        {errors?.message ? (
          <p id="fb-message-error" className="text-sm text-destructive">{errors.message}</p>
        ) : (
          <p id="fb-message-hint" className="text-xs text-muted-foreground">De 10 a {FEEDBACK_MAX_LENGTH} caracteres.</p>
        )}
      </div>

      {state?.message ? <p role="alert" className="text-sm text-destructive">{state.message}</p> : null}
      {state?.ok ? (
        <p role="status" className="text-sm font-medium">
          {sentKind === "question" ? `Gracias, hemos recibido tu pregunta. Te responderemos a ${email}.` : "Gracias, hemos recibido tu comentario."}
        </p>
      ) : null}

      {kind === "question" ? (
        <p data-sensitive className="text-sm text-muted-foreground">Te responderemos a {email}</p>
      ) : null}

      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>{kind === "question" ? "Enviar pregunta" : "Enviar comentario"}</Button>
      </div>
      <FormFeedback state={state} />
    </form>
  );
}
