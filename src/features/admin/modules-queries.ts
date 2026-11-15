import { asc, count, eq } from "drizzle-orm";
import { isModuleStatus, type ModuleStatus } from "@/domain/module";
import { getModuleDefinition } from "@/modules/registry";
import { requireModuleAdmin } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { appModule, user, userModule } from "@/server/db/schema";

/** R-MOD-24: solo metadatos de cuenta de quien esta invitado; nunca datos guardados dentro del modulo. */
export type InvitedAccount = { id: string; email: string; name: string; enabled: boolean };

export type AdminModuleRow = {
  code: string;
  name: string;
  description: string;
  status: ModuleStatus;
  sortOrder: number;
  /** R-MOD-07: sin entrada en el registro de codigo, el modulo no se muestra a los usuarios. */
  hasCode: boolean;
  enabledCount: number;
  invited: InvitedAccount[];
};

/** R-MOD-23, R-MOD-24: catalogo completo con cuantas cuentas lo tienen activo y las invitadas a cada beta. */
export async function listModulesAdmin(): Promise<AdminModuleRow[]> {
  await requireModuleAdmin();
  const db = getDb();
  const [modules, counts, invites] = await Promise.all([
    db.select().from(appModule).orderBy(asc(appModule.sortOrder), asc(appModule.code)),
    db.select({ code: userModule.moduleCode, total: count() }).from(userModule).where(eq(userModule.enabled, true)).groupBy(userModule.moduleCode),
    db
      .select({ code: userModule.moduleCode, id: user.id, email: user.email, name: user.name, enabled: userModule.enabled })
      .from(userModule)
      .innerJoin(user, eq(user.id, userModule.ownerId))
      .where(eq(userModule.betaGranted, true))
      .orderBy(asc(user.email)),
  ]);
  const enabledCount = new Map(counts.map((row) => [row.code, row.total]));
  return modules.flatMap((row) =>
    isModuleStatus(row.status)
      ? [
          {
            code: row.code,
            name: row.name,
            description: row.description,
            status: row.status,
            sortOrder: row.sortOrder,
            hasCode: getModuleDefinition(row.code) !== null,
            enabledCount: enabledCount.get(row.code) ?? 0,
            invited: invites.filter((invite) => invite.code === row.code).map((invite) => ({ id: invite.id, email: invite.email, name: invite.name, enabled: invite.enabled })),
          },
        ]
      : [],
  );
}
