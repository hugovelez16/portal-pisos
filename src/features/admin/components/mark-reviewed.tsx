"use client";

import { Check } from "lucide-react";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { markFeedbackReviewedAction, type AdminActionState } from "../actions";

/** R-COM-08, R-COM-09: el admin marca un comentario como revisado. */
export function MarkReviewed({ id }: { id: string }) {
  const [state, action, pending] = useActionState<AdminActionState>(() => markFeedbackReviewedAction(id), null);
  return (
    <form action={action} className="flex flex-col items-end gap-1">
      <Button type="submit" variant="outline" size="sm" disabled={pending}>
        <Check /> Marcar como revisado
      </Button>
      {state?.message ? <p role="alert" className="text-xs text-destructive">{state.message}</p> : null}
    </form>
  );
}
