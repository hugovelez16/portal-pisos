"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { canModerateAccount, parseBanReason } from "@/domain/admin";
import { deleteAccount } from "@/server/account-deletion";
import { z } from "zod";
import { requireAdmin, requireFeedbackAdmin } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { feedback, session, user } from "@/server/db/schema";
import { findAccount } from "./queries";

export type AdminActionState = { message?: string } | null;

const NOT_FOUND = "La cuenta no existe";

/** R-USR-19, R-USR-36: el actor es admin y el objetivo una cuenta `user` ajena, leida de la base. */
async function moderationTarget(targetId: string) {
  const actor = await requireAdmin();
  const target = await findAccount(targetId);
  if (!target) return { error: NOT_FOUND } as const;
  const decision = canModerateAccount(actor, target);
  if (!decision.ok) return { error: decision.message } as const;
  return { target } as const;
}

/** R-USR-20, R-USR-22, R-USR-39: bloqueo indefinido con motivo, cierra sesiones y no toca datos. */
export async function banAccountAction(
  targetId: string,
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const checked = await moderationTarget(targetId);
  if ("error" in checked) return { message: checked.error };
  const reason = parseBanReason(formData.get("reason"));
  if (!reason.ok) return { message: reason.message };

  await getDb().transaction(async (tx) => {
    await tx
      .update(user)
      .set({ banned: true, banReason: reason.reason, banExpires: null, updatedAt: new Date() })
      .where(eq(user.id, targetId));
    await tx.delete(session).where(eq(session.userId, targetId));
  });
  revalidatePath("/admin", "layout");
  return null;
}

/** R-USR-23: desbloquear pone `banned` en no y borra `banReason`. */
export async function unbanAccountAction(targetId: string): Promise<AdminActionState> {
  const checked = await moderationTarget(targetId);
  if ("error" in checked) return { message: checked.error };
  await getDb()
    .update(user)
    .set({ banned: false, banReason: null, banExpires: null, updatedAt: new Date() })
    .where(eq(user.id, targetId));
  revalidatePath("/admin", "layout");
  return null;
}

/** R-USR-25, R-USR-43: borrado inmediato con el mismo borrado en cascada que la purga (R-USR-42). */
export async function deleteAccountAction(targetId: string): Promise<AdminActionState> {
  const checked = await moderationTarget(targetId);
  if ("error" in checked) return { message: checked.error };
  await deleteAccount(getDb(), targetId);
  revalidatePath("/admin", "layout");
  return null;
}

/** R-COM-08, R-COM-09: solo el admin marca; fija `reviewedAt` y no cambia la fecha si ya estaba revisado. */
export async function markFeedbackReviewedAction(feedbackId: string): Promise<AdminActionState> {
  await requireFeedbackAdmin();
  const id = z.uuid().safeParse(feedbackId);
  if (!id.success) return { message: "El comentario no existe" };
  await getDb()
    .update(feedback)
    .set({ reviewedAt: new Date() })
    .where(and(eq(feedback.id, id.data), isNull(feedback.reviewedAt)));
  revalidatePath("/admin", "layout");
  return null;
}
