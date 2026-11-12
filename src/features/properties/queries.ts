import { and, count, desc, eq, isNotNull, isNull } from "drizzle-orm";
import { notFound } from "next/navigation";
import { z } from "zod";
import type { PropertyAssociations } from "@/domain/property";
import { requireUser } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { countPropertyServiceContracts } from "@/features/service-contracts/queries";
import { countPropertyLeases } from "@/features/leases/queries";
import { property, transaction } from "@/server/db/schema";

export type Property = typeof property.$inferSelect;
export type PropertyStatus = "active" | "archived";

/** R-INM-04: toda lectura filtra por el `owner_id` de la sesion; nunca llega del cliente. */
export async function listProperties(status: PropertyStatus): Promise<Property[]> {
  const actor = await requireUser();
  return getDb()
    .select()
    .from(property)
    .where(and(eq(property.ownerId, actor.id), status === "active" ? isNull(property.archivedAt) : isNotNull(property.archivedAt)))
    .orderBy(desc(property.createdAt));
}

/** R-INM-04, R-INM-11: numero de inmuebles activos y archivados del usuario. */
export async function countProperties(): Promise<Record<PropertyStatus, number>> {
  const actor = await requireUser();
  const rows = await getDb()
    .select({ archived: isNotNull(property.archivedAt), total: count() })
    .from(property)
    .where(eq(property.ownerId, actor.id))
    .groupBy(isNotNull(property.archivedAt));
  return {
    active: rows.find((row) => !row.archived)?.total ?? 0,
    archived: rows.find((row) => row.archived)?.total ?? 0,
  };
}

/** R-INM-04, R-INM-05: el inmueble de otro usuario o inexistente es `null`. */
export async function findProperty(id: string): Promise<Property | null> {
  const actor = await requireUser();
  if (!z.uuid().safeParse(id).success) return null;
  const [row] = await getDb()
    .select()
    .from(property)
    .where(and(eq(property.id, id), eq(property.ownerId, actor.id)))
    .limit(1);
  return row ?? null;
}

/** R-INM-05: igual que un `id` que no existe, responde 404. */
export async function getProperty(id: string): Promise<Property> {
  const found = await findProperty(id);
  if (!found) notFound();
  return found;
}

/**
 * Datos asociados que bloquean archivar (R-INM-24) o borrar (R-INM-14).
 * Cuentan los contratos de servicio (R-INM-14), los alquileres (R-INM-24) y los movimientos (R-INM-15).
 */
export async function getPropertyAssociations(
  propertyId: string,
): Promise<PropertyAssociations & { hasCurrentOrFutureLease: boolean }> {
  const actor = await requireUser();
  const [row] = await getDb()
    .select({ total: count() })
    .from(transaction)
    .where(and(eq(transaction.propertyId, propertyId), eq(transaction.ownerId, actor.id)));
  const leases = await countPropertyLeases(propertyId);
  return {
    serviceContracts: await countPropertyServiceContracts(propertyId),
    leases: leases.total,
    transactions: row?.total ?? 0,
    hasCurrentOrFutureLease: leases.currentOrFuture > 0,
  };
}
