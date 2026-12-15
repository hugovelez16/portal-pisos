import { and, asc, eq, isNull, or } from "drizzle-orm";
import { listLeaseOptions } from "@/features/leases/queries";
import { listContractOptions } from "@/features/service-contracts/queries";
import { requireUser } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { category, property } from "@/server/db/schema";

/** Fecha de hoy (AAAA-MM-DD) en Espana, para el valor inicial del formulario. */
export function todayInSpain(): string {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Madrid" });
}

/**
 * Opciones de los selects del formulario: inmuebles activos del usuario (R-MOV-03, R-MOV-14) y
 * categorias base o propias sin archivar (R-MOV-23, R-MOV-41). `keepCategoryId` conserva la
 * categoria archivada de un movimiento que se edita.
 */
export async function loadFormOptions(keepCategoryId?: string) {
  const actor = await requireUser();
  const db = getDb();
  const [properties, categories, contracts, leases] = await Promise.all([
    db
      .select({ id: property.id, alias: property.alias })
      .from(property)
      .where(and(eq(property.ownerId, actor.id), isNull(property.archivedAt)))
      .orderBy(asc(property.alias)),
    db
      .select()
      .from(category)
      .where(or(isNull(category.ownerId), eq(category.ownerId, actor.id)))
      .orderBy(asc(category.kind), asc(category.name)),
    listContractOptions(),
    listLeaseOptions(),
  ]);
  return {
    contracts,
    leases,
    properties: properties.map((p) => ({ id: p.id, label: p.alias })),
    categories: categories
      .filter((c) => !c.archivedAt || c.id === keepCategoryId)
      .map((c) => ({
        id: c.id,
        label: c.archivedAt ? `${c.name} (archivada)` : c.name,
        kind: c.kind as "income" | "expense",
      })),
  };
}
