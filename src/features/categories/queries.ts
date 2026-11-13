import { and, asc, countDistinct, eq, isNull, or } from "drizzle-orm";
import { requireUser } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { category, recurringTemplate, transaction } from "@/server/db/schema";

export type Category = typeof category.$inferSelect;

/** R-MOV-22, R-MOV-23: las base y las propias del usuario de la sesion, nunca las de otro. */
export async function listCategories(options: { includeArchived?: boolean } = {}): Promise<Category[]> {
  const actor = await requireUser();
  const visible = or(isNull(category.ownerId), eq(category.ownerId, actor.id));
  return getDb()
    .select()
    .from(category)
    .where(options.includeArchived ? visible : and(visible, isNull(category.archivedAt)))
    .orderBy(asc(category.kind), asc(category.name));
}

/** R-MOV-41, R-REC-31: categorias propias con su numero de movimientos y de plantillas recurrentes. */
export async function listOwnCategoriesWithUsage(): Promise<(Category & { transactions: number; templates: number })[]> {
  const actor = await requireUser();
  const rows = await getDb()
    .select({ category, transactions: countDistinct(transaction.id), templates: countDistinct(recurringTemplate.id) })
    .from(category)
    .leftJoin(transaction, and(eq(transaction.categoryId, category.id), eq(transaction.ownerId, actor.id)))
    .leftJoin(
      recurringTemplate,
      and(eq(recurringTemplate.categoryId, category.id), eq(recurringTemplate.ownerId, actor.id)),
    )
    .where(eq(category.ownerId, actor.id))
    .groupBy(category.id)
    .orderBy(asc(category.kind), asc(category.name));
  return rows.map((row) => ({ ...row.category, transactions: row.transactions, templates: row.templates }));
}
