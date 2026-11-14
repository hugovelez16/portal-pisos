import { and, eq } from "drizzle-orm";
import type { ModuleStatus } from "@/domain/module";
import { isModuleStatus } from "@/domain/module";
import { getDb } from "@/server/db/client";
import { appModule, userModule } from "@/server/db/schema";

export type ModuleAccessRow = { status: ModuleStatus; betaGranted: boolean; enabled: boolean };

/**
 * R-MOD-17, R-MOD-22: estado del modulo y activacion de este usuario. Filtra por su `owner_id`; sin
 * fila de `user_module` el modulo cuenta como no activado. Devuelve null si el modulo no existe.
 */
export async function findModuleAccess(ownerId: string, code: string): Promise<ModuleAccessRow | null> {
  const [row] = await getDb()
    .select({ status: appModule.status, betaGranted: userModule.betaGranted, enabled: userModule.enabled })
    .from(appModule)
    .leftJoin(userModule, and(eq(userModule.moduleCode, appModule.code), eq(userModule.ownerId, ownerId)))
    .where(eq(appModule.code, code));
  if (!row || !isModuleStatus(row.status)) return null;
  return { status: row.status, betaGranted: row.betaGranted ?? false, enabled: row.enabled ?? false };
}
