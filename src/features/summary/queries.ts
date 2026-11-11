import { and, asc, eq, gte, lte } from "drizzle-orm";
import type { SummaryTransaction } from "@/domain/summary";
import { requireUser } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { category, property, transaction } from "@/server/db/schema";

/**
 * R-MOV-02: los movimientos de un anio, siempre del usuario de la sesion (nunca llega del cliente).
 * R-MOV-31: incluye los de inmuebles archivados.
 */
export async function listSummaryTransactions(year: number): Promise<SummaryTransaction[]> {
  const actor = await requireUser();
  const rows = await getDb()
    .select({
      propertyId: transaction.propertyId,
      kind: transaction.kind,
      date: transaction.date,
      amountCents: transaction.amountCents,
      categoryId: transaction.categoryId,
      categoryName: category.name,
    })
    .from(transaction)
    .innerJoin(category, eq(category.id, transaction.categoryId))
    .where(
      and(
        eq(transaction.ownerId, actor.id),
        gte(transaction.date, `${year}-01-01`),
        lte(transaction.date, `${year}-12-31`),
      ),
    );
  return rows.map((row) => ({ ...row, kind: row.kind as "income" | "expense" }));
}

/** R-INM-04, R-INM-25: todos los inmuebles del usuario, activos y archivados. */
export async function listSummaryProperties() {
  const actor = await requireUser();
  return getDb()
    .select({ id: property.id, alias: property.alias, archivedAt: property.archivedAt })
    .from(property)
    .where(eq(property.ownerId, actor.id))
    .orderBy(asc(property.alias));
}
