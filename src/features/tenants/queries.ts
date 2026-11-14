import { and, asc, count, eq, isNotNull, isNull } from "drizzle-orm";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { leaseTenant, tenant } from "@/server/db/schema";

export type Tenant = typeof tenant.$inferSelect;
export type TenantStatus = "active" | "archived";

/** R-ALQ-03: toda lectura filtra por el `owner_id` de la sesion; nunca llega del cliente. */
export async function listTenants(status: TenantStatus): Promise<(Tenant & { leaseCount: number })[]> {
  const actor = await requireUser();
  const rows = await getDb()
    .select({ tenant, leaseCount: count(leaseTenant.leaseId) })
    .from(tenant)
    .leftJoin(leaseTenant, and(eq(leaseTenant.tenantId, tenant.id), eq(leaseTenant.ownerId, actor.id)))
    .where(and(eq(tenant.ownerId, actor.id), status === "active" ? isNull(tenant.archivedAt) : isNotNull(tenant.archivedAt)))
    .groupBy(tenant.id)
    .orderBy(asc(tenant.name));
  return rows.map((row) => ({ ...row.tenant, leaseCount: row.leaseCount }));
}

/** R-ALQ-03: numero de inquilinos activos y archivados del usuario. */
export async function countTenants(): Promise<Record<TenantStatus, number>> {
  const actor = await requireUser();
  const rows = await getDb()
    .select({ archived: isNotNull(tenant.archivedAt), total: count() })
    .from(tenant)
    .where(eq(tenant.ownerId, actor.id))
    .groupBy(isNotNull(tenant.archivedAt));
  return {
    active: rows.find((row) => !row.archived)?.total ?? 0,
    archived: rows.find((row) => row.archived)?.total ?? 0,
  };
}

/** R-ALQ-03, R-ALQ-04: el inquilino de otro usuario o inexistente es `null`. */
export async function findTenant(id: string): Promise<Tenant | null> {
  const actor = await requireUser();
  if (!z.uuid().safeParse(id).success) return null;
  const [row] = await getDb()
    .select()
    .from(tenant)
    .where(and(eq(tenant.id, id), eq(tenant.ownerId, actor.id)))
    .limit(1);
  return row ?? null;
}

/** R-ALQ-04: igual que un `id` que no existe, responde 404. */
export async function getTenant(id: string): Promise<Tenant> {
  const found = await findTenant(id);
  if (!found) notFound();
  return found;
}

/** R-ALQ-29: los activos se ofrecen como titular; `keepIds` conserva los titulares actuales aunque esten archivados. */
export async function listTenantOptions(keepIds: string[] = []): Promise<{ id: string; label: string }[]> {
  const actor = await requireUser();
  const rows = await getDb()
    .select({ id: tenant.id, name: tenant.name, archivedAt: tenant.archivedAt })
    .from(tenant)
    .where(eq(tenant.ownerId, actor.id))
    .orderBy(asc(tenant.name));
  return rows
    .filter((row) => row.archivedAt === null || keepIds.includes(row.id))
    .map((row) => ({ id: row.id, label: row.archivedAt ? `${row.name} (archivado)` : row.name }));
}
