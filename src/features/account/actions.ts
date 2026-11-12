"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { deletionDateFrom, deletionEmailMatches } from "@/domain/account-deletion";
import { scheduleAccountDeletion } from "@/server/account-deletion";
import { requireUser } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { user } from "@/server/db/schema";
import { deletionSchema, noticeSchema, profileSchema } from "./schema";

export type AccountState = {
  ok?: boolean;
  fieldErrors?: { name?: string; expiryNoticeDays?: string; email?: string };
} | null;

/** R-USR-46: el nombre se cambia solo en la cuenta de la sesion (el `id` nunca llega del cliente). */
export async function updateProfileAction(_prev: AccountState, formData: FormData): Promise<AccountState> {
  const actor = await requireUser();
  const parsed = profileSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) return { fieldErrors: { name: parsed.error.issues[0]?.message } };
  await getDb().update(user).set({ name: parsed.data.name, updatedAt: new Date() }).where(eq(user.id, actor.id));
  revalidatePath("/", "layout");
  return { ok: true };
}

/** R-USR-46: `expiryNoticeDays` entero de 7 a 180; fuera de rango se rechaza sin guardar. */
export async function updateNoticeDaysAction(_prev: AccountState, formData: FormData): Promise<AccountState> {
  const actor = await requireUser();
  const parsed = noticeSchema.safeParse({ expiryNoticeDays: formData.get("expiryNoticeDays") });
  if (!parsed.success) return { fieldErrors: { expiryNoticeDays: parsed.error.issues[0]?.message } };
  await getDb()
    .update(user)
    .set({ expiryNoticeDays: parsed.data.expiryNoticeDays, updatedAt: new Date() })
    .where(eq(user.id, actor.id));
  revalidatePath("/", "layout");
  return { ok: true };
}

const EMAIL_MISMATCH = "No es el email de tu cuenta. Revísalo; las mayúsculas dan igual.";

/**
 * R-USR-40, R-USR-41: con el email de la cuenta (sin distinguir mayusculas), programa el borrado a
 * 30 dias y cierra todas las sesiones. La cuenta es siempre la de la sesion; el formulario solo
 * aporta el email escrito.
 */
export async function scheduleDeletionAction(_prev: AccountState, formData: FormData): Promise<AccountState> {
  const actor = await requireUser();
  const parsed = deletionSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) return { fieldErrors: { email: parsed.error.issues[0]?.message } };
  if (!deletionEmailMatches(parsed.data.email, actor.email)) return { fieldErrors: { email: EMAIL_MISMATCH } };

  const at = deletionDateFrom(new Date());
  await scheduleAccountDeletion(getDb(), actor.id, at);
  // Las sesiones ya no existen en la base; se borran tambien las cookies de Better Auth del navegador.
  const jar = await cookies();
  for (const { name } of jar.getAll()) {
    if (name.includes("better-auth.")) jar.delete(name);
  }
  redirect(`/borrado-programado?fecha=${encodeURIComponent(at.toISOString())}`);
}
