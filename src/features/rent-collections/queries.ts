import { and, asc, desc, eq, isNotNull } from "drizzle-orm";
import { z } from "zod";
import { requireUser } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { category, rentCollectionLine, transaction } from "@/server/db/schema";

export type CollectionLineRow = typeof rentCollectionLine.$inferSelect;
export type Collection = { transaction: typeof transaction.$inferSelect; lines: CollectionLineRow[] };

/** R-MOV-02, R-MOV-04: el cobro de otro usuario, inexistente o que no es un cobro es `null`. */
export async function findCollection(id: string): Promise<Collection | null> {
  const actor = await requireUser();
  if (!z.uuid().safeParse(id).success) return null;
  const [row] = await getDb()
    .select()
    .from(transaction)
    .where(and(eq(transaction.id, id), eq(transaction.ownerId, actor.id), isNotNull(transaction.leaseId)))
    .limit(1);
  if (!row) return null;
  const lines = await getDb()
    .select()
    .from(rentCollectionLine)
    .where(eq(rentCollectionLine.transactionId, row.id))
    .orderBy(asc(rentCollectionLine.position));
  return { transaction: row, lines };
}

export type SourceExpenseOption = { id: string; date: string; amountCents: number; categoryName: string };

/** R-MOV-19, R-MOV-02: gastos del inmueble y del usuario que se pueden enlazar como factura de origen. */
export async function listSourceExpenses(propertyId: string): Promise<SourceExpenseOption[]> {
  const actor = await requireUser();
  if (!z.uuid().safeParse(propertyId).success) return [];
  const rows = await getDb()
    .select({ id: transaction.id, date: transaction.date, amountCents: transaction.amountCents, categoryName: category.name })
    .from(transaction)
    .innerJoin(category, eq(category.id, transaction.categoryId))
    .where(and(eq(transaction.ownerId, actor.id), eq(transaction.propertyId, propertyId), eq(transaction.kind, "expense")))
    .orderBy(desc(transaction.date), desc(transaction.createdAt))
    .limit(100);
  return rows;
}

/** R-MOV-34: cuantas lineas de cobro del usuario enlazan este gasto como origen. */
export async function countLinesLinkedToExpense(expenseId: string): Promise<number> {
  const actor = await requireUser();
  if (!z.uuid().safeParse(expenseId).success) return 0;
  const rows = await getDb()
    .select({ id: rentCollectionLine.id })
    .from(rentCollectionLine)
    .innerJoin(transaction, eq(transaction.id, rentCollectionLine.transactionId))
    .where(and(eq(rentCollectionLine.sourceExpenseId, expenseId), eq(transaction.ownerId, actor.id)));
  return rows.length;
}
