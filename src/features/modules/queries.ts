import { and, asc, eq } from "drizzle-orm";
import { canSeeModule, canUseModule, isModuleStatus, type ModuleStatus } from "@/domain/module";
import { getModuleDefinition } from "@/modules/registry";
import { requireUser } from "@/server/auth/authorization";
import type { SessionUser } from "@/server/auth/session";
import { getDb } from "@/server/db/client";
import { appModule, userModule } from "@/server/db/schema";

export type CatalogCard = { code: string; name: string; description: string; status: ModuleStatus; enabled: boolean };

/** Modulos del catalogo con la activacion de este usuario; filtra por su `owner_id` (R-MOD-22). */
async function listModulesFor(owner: SessionUser) {
  const rows = await getDb()
    .select({
      code: appModule.code,
      name: appModule.name,
      description: appModule.description,
      status: appModule.status,
      betaGranted: userModule.betaGranted,
      enabled: userModule.enabled,
    })
    .from(appModule)
    .leftJoin(userModule, and(eq(userModule.moduleCode, appModule.code), eq(userModule.ownerId, owner.id)))
    .orderBy(asc(appModule.sortOrder), asc(appModule.code));
  return rows.flatMap((row) =>
    // R-MOD-07: una fila sin entrada en el registro no se muestra.
    isModuleStatus(row.status) && getModuleDefinition(row.code)
      ? [{ ...row, status: row.status, betaGranted: row.betaGranted ?? false, enabled: row.enabled ?? false }]
      : [],
  );
}

/** R-MOD-06: una tarjeta por cada modulo visible para el usuario segun R-MOD-05, por `sortOrder`. */
export async function listCatalog(): Promise<CatalogCard[]> {
  const owner = await requireUser();
  const rows = await listModulesFor(owner);
  return rows
    .filter((row) => canSeeModule(owner, row))
    .map(({ code, name, description, status, enabled }) => ({ code, name, description, status, enabled }));
}

/** R-MOD-19, R-MOD-20: codigos de los modulos que este usuario puede usar; alimentan menu y botones. */
export async function listEnabledModuleCodes(owner: SessionUser): Promise<string[]> {
  const rows = await listModulesFor(owner);
  return rows.filter((row) => canUseModule(owner, row)).map((row) => row.code);
}
