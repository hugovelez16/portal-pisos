import { and, asc, count, eq, isNotNull, isNull } from "drizzle-orm";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { groupActiveLeasesByTenant } from "@/domain/tenant";
import { lease, leaseTenant, property, tenant } from "@/server/db/schema";
import { todayIso } from "@/features/leases/queries";

export type Tenant = typeof tenant.$inferSelect;
export type TenantStatus = "active" | "archived";

export type ActiveLease = { leaseId: string; propertyId: string; propertyAlias: string; startDate: string; endDate: string };
export type TenantWithActiveLeases = Tenant & { activeLeases: ActiveLease[]; leaseCount?: number };

/** R-EST-12, R-ALQ-03: inquilinos no archivados con contrato vigente hoy; todo filtra por `owner_id`. */
async function loadActiveLeaseTenants(): Promise<TenantWithActiveLeases[]> {
  const actor = await requireUser();
  const rows = await getDb()
    .select({
      tenant,
      leaseId: lease.id,
      propertyId: property.id,
      propertyAlias: property.alias,
      startDate: lease.startDate,
      endDate: lease.endDate,
      terminationDate: lease.terminationDate,
    })
    .from(leaseTenant)
    .innerJoin(tenant, and(eq(tenant.id, leaseTenant.tenantId), eq(tenant.ownerId, actor.id), isNull(tenant.archivedAt)))
    .innerJoin(lease, and(eq(lease.id, leaseTenant.leaseId), eq(lease.ownerId, actor.id)))
    .innerJoin(property, and(eq(property.id, lease.propertyId), eq(property.ownerId, actor.id)))
    .where(eq(leaseTenant.ownerId, actor.id))
    .orderBy(asc(tenant.name), asc(lease.startDate));
  const byTenant = groupActiveLeasesByTenant(
    rows.map((row) => ({ ...row, tenantId: row.tenant.id })),
    todayIso(),
  );
  return [...byTenant.values()].map((leases) => ({
    ...leases[0]!.tenant,
    activeLeases: leases.map(({ leaseId, propertyId, propertyAlias, startDate, endDate, terminationDate }) => ({
      leaseId,
      propertyId,
      propertyAlias,
      startDate,
      endDate: terminationDate ?? endDate,
    })),
  }));
}

/** R-EST-12: inquilinos con contrato vigente, con inmueble y fechas (fin efectiva, R-ALQ-31). */
export async function listTenantsWithActiveLease(): Promise<TenantWithActiveLeases[]> {
  return loadActiveLeaseTenants();
}

/** R-EST-12: numero de inquilinos con contrato vigente. */
export async function countTenantsWithActiveLease(): Promise<number> {
  return (await loadActiveLeaseTenants()).length;
}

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
