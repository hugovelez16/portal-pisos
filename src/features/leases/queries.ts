import { and, asc, count, desc, eq, gte, sql } from "drizzle-orm";
import { z } from "zod";
import { requireUser } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { lease, tenant } from "@/server/db/schema";

export type Lease = typeof lease.$inferSelect;
export type LeaseRow = Lease & { tenantName: string };

/** Hoy como `AAAA-MM-DD` (hora local del servidor). */
export function todayIso(): string {
  return new Date().toLocaleDateString("sv-SE");
}

/** R-ALQ-03: los contratos de un inmueble del usuario, con el nombre del titular. */
export async function listLeases(propertyId: string): Promise<LeaseRow[]> {
  const actor = await requireUser();
  if (!z.uuid().safeParse(propertyId).success) return [];
  const rows = await getDb()
    .select({ lease, tenantName: tenant.name })
    .from(lease)
    .innerJoin(tenant, and(eq(tenant.id, lease.tenantId), eq(tenant.ownerId, actor.id)))
    .where(and(eq(lease.propertyId, propertyId), eq(lease.ownerId, actor.id)))
    .orderBy(desc(lease.startDate), asc(tenant.name));
  return rows.map((row) => ({ ...row.lease, tenantName: row.tenantName }));
}

/** R-ALQ-03, R-ALQ-04: el contrato de otro usuario o inexistente es `null`. */
export async function findLease(id: string): Promise<Lease | null> {
  const actor = await requireUser();
  if (!z.uuid().safeParse(id).success) return null;
  const [row] = await getDb()
    .select()
    .from(lease)
    .where(and(eq(lease.id, id), eq(lease.ownerId, actor.id)))
    .limit(1);
  return row ?? null;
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
