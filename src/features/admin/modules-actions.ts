"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { parseModuleEdit } from "@/domain/module";
import { requireModuleAdmin } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { appModule, user, userModule } from "@/server/db/schema";

export type ModuleAdminState = { message?: string } | null;

const NOT_FOUND = "El módulo no existe";

/** R-MOD-02: el codigo de una fila existente; cualquier otro valor se trata como inexistente. */
async function findModuleStatus(code: string): Promise<string | null> {
  const [row] = await getDb().select({ status: appModule.status }).from(appModule).where(eq(appModule.code, code));
  return row?.status ?? null;
}

/** R-MOD-23: edita estado, nombre, descripcion y orden. `code` y `pricing` no se pueden cambiar (R-MOD-02, R-MOD-03). */
export async function updateModuleAction(code: string, _prev: ModuleAdminState, formData: FormData): Promise<ModuleAdminState> {
  await requireModuleAdmin();
  const parsed = parseModuleEdit({
    status: formData.get("status"),
    name: formData.get("name"),
    description: formData.get("description"),
    sortOrder: formData.get("sortOrder"),
  });
  if (!parsed.ok) return { message: parsed.message };
  // R-MOD-13: cambiar el estado, `disabled` incluido, no toca `user_module` ni los datos de modulo.
  const updated = await getDb().update(appModule).set(parsed.value).where(eq(appModule.code, code)).returning({ code: appModule.code });
  if (updated.length === 0) return { message: NOT_FOUND };
  revalidatePath("/", "layout");
  return null;
}

const emailSchema = z.string().trim().toLowerCase().pipe(z.email());

/**
 * R-MOD-14, R-MOD-15, R-MOD-21: invita a una cuenta a un modulo `beta`. Crea la fila con `enabled` = false si
 * no existia (el usuario lo activa despues); si existia, conserva su `enabled`. Es la unica via que fija el
 * `owner_id` de otra cuenta.
 */
export async function inviteToBetaAction(code: string, _prev: ModuleAdminState, formData: FormData): Promise<ModuleAdminState> {
  await requireModuleAdmin();
  const email = emailSchema.safeParse(formData.get("email"));
  if (!email.success) return { message: "Escribe un correo válido" };
  const status = await findModuleStatus(code);
  if (status === null) return { message: NOT_FOUND };
  if (status !== "beta") return { message: "Solo se invita a módulos en estado Beta" };

  const db = getDb();
  const [account] = await db.select({ id: user.id }).from(user).where(eq(user.email, email.data));
  if (!account) return { message: "No hay ninguna cuenta con ese correo" };
  await db
    .insert(userModule)
    .values({ ownerId: account.id, moduleCode: code, enabled: false, betaGranted: true })
    .onConflictDoUpdate({ target: [userModule.ownerId, userModule.moduleCode], set: { betaGranted: true } });
  revalidatePath("/admin", "layout");
  return null;
}

/** R-MOD-15: quitar la invitacion pone `betaGranted` y `enabled` en false y conserva los datos. */
export async function revokeBetaAction(code: string, ownerId: string): Promise<ModuleAdminState> {
  await requireModuleAdmin();
  const id = z.string().min(1).safeParse(ownerId);
  if (!id.success) return { message: "La cuenta no existe" };
  const revoked = await getDb()
    .update(userModule)
    .set({ betaGranted: false, enabled: false })
    .where(and(eq(userModule.moduleCode, code), eq(userModule.ownerId, id.data)))
    .returning({ code: userModule.moduleCode });
  if (revoked.length === 0) return { message: NOT_FOUND };
  revalidatePath("/", "layout");
  return null;
}
