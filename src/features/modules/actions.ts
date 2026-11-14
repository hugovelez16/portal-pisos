"use server";

import { revalidatePath } from "next/cache";
import { notFound } from "next/navigation";
import { z } from "zod";
import { canActivateModule } from "@/domain/module";
import { getModuleDefinition } from "@/modules/registry";
import { requireUser } from "@/server/auth/authorization";
import { findModuleAccess } from "@/server/auth/modules";
import { getDb } from "@/server/db/client";
import { userModule } from "@/server/db/schema";

const codeSchema = z.string().min(1).max(64).regex(/^[a-z0-9-]+$/);

/**
 * R-MOD-08 a R-MOD-12: activa o desactiva un modulo del usuario de la sesion. Un modulo que no ve
 * (u oculto, apagado o sin codigo) se trata como inexistente. Repetir el mismo estado no cambia nada
 * (R-MOD-11). `owner_id` sale de la sesion y `betaGranted` no se toca nunca (R-MOD-14, R-MOD-21).
 */
async function setEnabled(code: string, enabled: boolean): Promise<void> {
  const actor = await requireUser();
  const parsed = codeSchema.safeParse(code);
  if (!parsed.success || !getModuleDefinition(parsed.data)) notFound();
  const access = await findModuleAccess(actor.id, parsed.data);
  if (!access || !canActivateModule(actor, access)) notFound();

  if (access.enabled !== enabled) {
    const now = new Date();
    await getDb()
      .insert(userModule)
      .values({ ownerId: actor.id, moduleCode: parsed.data, enabled, enabledAt: now })
      .onConflictDoUpdate({
        target: [userModule.ownerId, userModule.moduleCode],
        // R-MOD-09: activar renueva `enabledAt`; R-MOD-10: desactivar conserva los datos.
        set: enabled ? { enabled, enabledAt: now } : { enabled },
      });
  }
  revalidatePath("/", "layout");
}

/** R-MOD-09 */
export async function enableModuleAction(code: string): Promise<void> {
  await setEnabled(code, true);
}

/** R-MOD-10 */
export async function disableModuleAction(code: string): Promise<void> {
  await setEnabled(code, false);
}
