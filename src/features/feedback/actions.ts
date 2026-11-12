"use server";

import { and, count, eq, gte } from "drizzle-orm";
import { feedbackRateWindowStart, isFeedbackRateLimited } from "@/domain/feedback";
import { requireUser } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { feedback } from "@/server/db/schema";
import { feedbackSchema } from "./schema";

export type FeedbackState = {
  ok?: boolean;
  message?: string;
  fieldErrors?: { kind?: string; section?: string; message?: string };
} | null;

const RATE_LIMITED = "Has llegado al máximo 10 comentarios por hora. Inténtalo más tarde.";

/**
 * R-COM-04: el comentario es siempre del usuario de la sesion (el `owner_id` nunca llega del
 * cliente). R-COM-06: con 10 enviados en la ultima hora se rechaza sin guardar.
 */
export async function submitFeedbackAction(_prev: FeedbackState, formData: FormData): Promise<FeedbackState> {
  const actor = await requireUser();
  const parsed = feedbackSchema.safeParse({
    kind: formData.get("kind"),
    section: formData.get("section"),
    message: formData.get("message"),
    path: formData.get("path"),
  });
  if (!parsed.success) {
    const fieldErrors: NonNullable<FeedbackState>["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (field === "kind" || field === "section" || field === "message") fieldErrors[field] ??= issue.message;
    }
    return { fieldErrors };
  }

  const db = getDb();
  const [recent] = await db
    .select({ total: count() })
    .from(feedback)
    .where(and(eq(feedback.ownerId, actor.id), gte(feedback.createdAt, feedbackRateWindowStart(new Date()))));
  if (isFeedbackRateLimited(recent?.total ?? 0)) return { message: RATE_LIMITED };

  await db.insert(feedback).values({
    ownerId: actor.id,
    kind: parsed.data.kind,
    section: parsed.data.section,
    message: parsed.data.message,
    appVersion: process.env.APP_VERSION || "dev",
    path: parsed.data.path,
  });
  return { ok: true };
}
