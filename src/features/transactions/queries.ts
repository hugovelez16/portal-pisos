import { and, desc, eq, gte, lte, type SQL } from "drizzle-orm";
import { z } from "zod";
import { requireUser } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { category, property, transaction } from "@/server/db/schema";
import type { TransactionFilters } from "./schema";

export type Transaction = typeof transaction.$inferSelect;
export type TransactionRow = Transaction & { propertyAlias: string; categoryName: string; propertyArchived: boolean };

/** R-MOV-02: toda lectura filtra por el `owner_id` de la sesion; nunca llega del cliente. */
export async function listTransactions(
  filters: TransactionFilters & { limit?: number } = {},
): Promise<TransactionRow[]> {
  const actor = await requireUser();
  const conditions: SQL[] = [eq(transaction.ownerId, actor.id)];
  if (filters.inmueble) conditions.push(eq(transaction.propertyId, filters.inmueble));
  if (filters.categoria) conditions.push(eq(transaction.categoryId, filters.categoria));
  if (filters.tipo) conditions.push(eq(transaction.kind, filters.tipo));
  if (filters.desde) conditions.push(gte(transaction.date, filters.desde));
  if (filters.hasta) conditions.push(lte(transaction.date, filters.hasta));

  const rows = await getDb()
    .select({
      transaction,
      propertyAlias: property.alias,
      propertyArchived: property.archivedAt,
      categoryName: category.name,
    })
    .from(transaction)
    .innerJoin(property, and(eq(property.id, transaction.propertyId), eq(property.ownerId, actor.id)))
    .innerJoin(category, eq(category.id, transaction.categoryId))
    .where(and(...conditions))
    .orderBy(desc(transaction.date), desc(transaction.createdAt))
    .limit(filters.limit ?? 500);
  return rows.map((row) => ({
    ...row.transaction,
    propertyAlias: row.propertyAlias,
    categoryName: row.categoryName,
    propertyArchived: row.propertyArchived !== null,
  }));
}

/** R-MOV-02, R-MOV-04: el movimiento de otro usuario o inexistente es `null`. */
export async function findTransaction(id: string): Promise<Transaction | null> {
  const actor = await requireUser();
  if (!z.uuid().safeParse(id).success) return null;
  const [row] = await getDb()
    .select()
    .from(transaction)
    .where(and(eq(transaction.id, id), eq(transaction.ownerId, actor.id)))
    .limit(1);
  return row ?? null;
}

/** R-MOV-03: el inmueble de otro usuario o inexistente es `null`. */
export async function findOwnedProperty(id: string) {
  const actor = await requireUser();
  if (!z.uuid().safeParse(id).success) return null;
  const [row] = await getDb()
    .select()
    .from(property)
    .where(and(eq(property.id, id), eq(property.ownerId, actor.id)))
    .limit(1);
  return row ?? null;
}
