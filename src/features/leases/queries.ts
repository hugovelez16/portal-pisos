import { and, asc, count, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { requireUser } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { lease, leaseTenant, property, tenant } from "@/server/db/schema";

export type Lease = typeof lease.$inferSelect;
/** R-ALQ-17: `tenantNames` va en orden alfabetico; `tenantName` los une para etiquetas. */
export type LeaseRow = Lease & { tenantIds: string[]; tenantNames: string[]; tenantName: string };
export type LeaseWithTenants = Lease & { tenantIds: string[] };

/** R-ALQ-05: solo inquilinos del usuario, por `owner_id` en el enlace y en el inquilino. */
async function tenantsOfLeases(ownerId: string, leaseIds: string[]): Promise<Map<string, { id: string; name: string }[]>> {
  const byLease = new Map<string, { id: string; name: string }[]>();
  if (leaseIds.length === 0) return byLease;
  const rows = await getDb()
    .select({ leaseId: leaseTenant.leaseId, id: tenant.id, name: tenant.name })
    .from(leaseTenant)
    .innerJoin(tenant, and(eq(tenant.id, leaseTenant.tenantId), eq(tenant.ownerId, ownerId)))
    .where(and(eq(leaseTenant.ownerId, ownerId), inArray(leaseTenant.leaseId, leaseIds)))
    .orderBy(asc(tenant.name), asc(tenant.id));
  for (const row of rows) byLease.set(row.leaseId, [...(byLease.get(row.leaseId) ?? []), { id: row.id, name: row.name }]);
  return byLease;
}

/** Hoy como `AAAA-MM-DD` (hora local del servidor). */
export function todayIso(): string {
  return new Date().toLocaleDateString("sv-SE");
}

/** R-ALQ-03: los contratos de un inmueble del usuario, con todos sus inquilinos. */
export async function listLeases(propertyId: string): Promise<LeaseRow[]> {
  const actor = await requireUser();
  if (!z.uuid().safeParse(propertyId).success) return [];
  const rows = await getDb()
    .select()
    .from(lease)
    .where(and(eq(lease.propertyId, propertyId), eq(lease.ownerId, actor.id)))
    .orderBy(desc(lease.startDate), asc(lease.createdAt));
  const tenants = await tenantsOfLeases(actor.id, rows.map((row) => row.id));
  return rows.map((row) => {
    const list = tenants.get(row.id) ?? [];
    return { ...row, tenantIds: list.map((t) => t.id), tenantNames: list.map((t) => t.name), tenantName: list.map((t) => t.name).join(", ") };
  });
}

/** R-ALQ-03, R-ALQ-04: el contrato de otro usuario o inexistente es `null`. */
export async function findLease(id: string): Promise<LeaseWithTenants | null> {
  const actor = await requireUser();
  if (!z.uuid().safeParse(id).success) return null;
  const [row] = await getDb()
    .select()
    .from(lease)
    .where(and(eq(lease.id, id), eq(lease.ownerId, actor.id)))
    .limit(1);
  if (!row) return null;
  const tenants = await tenantsOfLeases(actor.id, [row.id]);
  return { ...row, tenantIds: (tenants.get(row.id) ?? []).map((t) => t.id) };
}

/** R-ALQ-17: contratos de un inquilino del usuario (para su ficha). */
export async function listTenantLeases(tenantId: string): Promise<{ id: string; propertyId: string; propertyAlias: string; startDate: string; endDate: string; terminationDate: string | null }[]> {
  const actor = await requireUser();
  if (!z.uuid().safeParse(tenantId).success) return [];
  return getDb()
    .select({
      id: lease.id,
      propertyId: lease.propertyId,
      propertyAlias: property.alias,
      startDate: lease.startDate,
      endDate: lease.endDate,
      terminationDate: lease.terminationDate,
    })
    .from(leaseTenant)
    .innerJoin(lease, and(eq(lease.id, leaseTenant.leaseId), eq(lease.ownerId, actor.id)))
    .innerJoin(property, and(eq(property.id, lease.propertyId), eq(property.ownerId, actor.id)))
    .where(and(eq(leaseTenant.tenantId, tenantId), eq(leaseTenant.ownerId, actor.id)))
    .orderBy(desc(lease.startDate));
}

/** R-INM-14, R-INM-24: contratos del inmueble y cuantos siguen vigentes o son futuros. */
export async function countPropertyLeases(propertyId: string): Promise<{ total: number; currentOrFuture: number }> {
  const actor = await requireUser();
  const own = and(eq(lease.propertyId, propertyId), eq(lease.ownerId, actor.id));
  const [all] = await getDb().select({ total: count() }).from(lease).where(own);
  const [open] = await getDb()
    .select({ total: count() })
    .from(lease)
    .where(and(own, gte(sql`coalesce(${lease.terminationDate}, ${lease.endDate})`, todayIso())));
  return { total: all?.total ?? 0, currentOrFuture: open?.total ?? 0 };
}

export type LeaseOption = { id: string; propertyId: string; label: string };

function esDate(iso: string): string {
  return iso.split("-").reverse().join("/");
}

/**
 * R-MOV-42: contratos de alquiler del usuario para vincular desde el alta de un movimiento,
 * vigentes, finalizados y rescindidos (R-MOV-11). Solo filas con `owner_id` de la sesion (ADR-0002).
 */
export async function listLeaseOptions(): Promise<LeaseOption[]> {
  const actor = await requireUser();
  const rows = await getDb()
    .select()
    .from(lease)
    .where(eq(lease.ownerId, actor.id))
    .orderBy(desc(lease.startDate), asc(lease.createdAt));
  const tenants = await tenantsOfLeases(actor.id, rows.map((row) => row.id));
  return rows.map((row) => {
    const names = (tenants.get(row.id) ?? []).map((t) => t.name).join(", ") || "Sin inquilino";
    return { id: row.id, propertyId: row.propertyId, label: `${names} (${esDate(row.startDate)} a ${esDate(row.terminationDate ?? row.endDate)})` };
  });
}
