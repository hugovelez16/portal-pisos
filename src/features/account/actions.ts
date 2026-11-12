"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { user } from "@/server/db/schema";
import { noticeSchema, profileSchema } from "./schema";

export type AccountState = { ok?: boolean; fieldErrors?: { name?: string; expiryNoticeDays?: string } } | null;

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
