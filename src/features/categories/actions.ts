"use server";

import { and, count, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { decideCategoryRemoval, validateOwnCategoryName } from "@/domain/category";
import { requireUser } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { category, recurringTemplate, transaction } from "@/server/db/schema";
import { categoryIdSchema, categorySchema, renameSchema } from "./schema";

export type CategoryState = { message?: string; fieldErrors?: { name?: string; kind?: string }; ok?: boolean } | null;

const NAME_MESSAGES = {
  empty: "Escribe un nombre",
  duplicate: "Ya tienes una categoría con ese nombre",
  "base-name": "Ese nombre ya lo usa una categoría base",
} as const;

function isUniqueViolation(error: unknown): boolean {
  let current: unknown = error;
  while (current && typeof current === "object") {
    if ((current as { code?: unknown }).code === "23505") return true;
    current = (current as { cause?: unknown }).cause;
  }
  return false;
}

/** Nombres de las demas categorias propias del usuario (R-MOV-39). */
async function otherOwnNames(ownerId: string, exceptId?: string): Promise<string[]> {
  const rows = await getDb()
    .select({ name: category.name })
    .from(category)
    .where(and(eq(category.ownerId, ownerId), exceptId ? ne(category.id, exceptId) : undefined));
  return rows.map((row) => row.name);
}

/** R-MOV-23: el dueño es la sesion. R-MOV-36: el tipo se elige aqui y no cambia. */
export async function createCategoryAction(_prev: CategoryState, formData: FormData): Promise<CategoryState> {
  const actor = await requireUser();
  const parsed = categorySchema.safeParse({ name: formData.get("name"), kind: formData.get("kind") });
  if (!parsed.success) {
    const fieldErrors: NonNullable<CategoryState>["fieldErrors"] = {};
    for (const issue of parsed.error.issues) fieldErrors[issue.path[0] as "name" | "kind"] ??= issue.message;
    return { fieldErrors };
  }
  const check = validateOwnCategoryName(parsed.data.name, await otherOwnNames(actor.id));
  if (!check.ok) return { fieldErrors: { name: NAME_MESSAGES[check.reason] } };

  try {
    await getDb().insert(category).values({ ownerId: actor.id, name: parsed.data.name, kind: parsed.data.kind });
  } catch (error) {
    if (isUniqueViolation(error)) return { fieldErrors: { name: NAME_MESSAGES.duplicate } };
    throw error;
  }
  revalidatePath("/ajustes/categorias");
  return { ok: true };
}

/** R-MOV-40: renombrar; los movimientos no cambian. Las base no se tocan (R-MOV-22). */
export async function renameCategoryAction(id: string, _prev: CategoryState, formData: FormData): Promise<CategoryState> {
  const actor = await requireUser();
  if (!categoryIdSchema.safeParse(id).success) return { message: "La categoría no existe" };
  const parsed = renameSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) return { fieldErrors: { name: parsed.error.issues[0]?.message } };
  const check = validateOwnCategoryName(parsed.data.name, await otherOwnNames(actor.id, id));
  if (!check.ok) return { fieldErrors: { name: NAME_MESSAGES[check.reason] } };

  try {
    const updated = await getDb()
      .update(category)
      .set({ name: parsed.data.name })
      .where(and(eq(category.id, id), eq(category.ownerId, actor.id)))
      .returning({ id: category.id });
    if (updated.length === 0) return { message: "La categoría no existe" };
  } catch (error) {
    if (isUniqueViolation(error)) return { fieldErrors: { name: NAME_MESSAGES.duplicate } };
    throw error;
  }
  revalidatePath("/ajustes/categorias");
  return { ok: true };
}

/** R-MOV-41, R-REC-31: sin movimientos ni plantillas se borra; si no, se archiva. */
export async function removeCategoryAction(id: string): Promise<CategoryState> {
  const actor = await requireUser();
  if (!categoryIdSchema.safeParse(id).success) return { message: "La categoría no existe" };
  const db = getDb();
  const [own] = await db
    .select({ id: category.id })
    .from(category)
    .where(and(eq(category.id, id), eq(category.ownerId, actor.id)))
    .limit(1);
  if (!own) return { message: "La categoría no existe" };

  const [usage] = await db
    .select({ total: count() })
    .from(transaction)
    .where(and(eq(transaction.categoryId, id), eq(transaction.ownerId, actor.id)));
  const [templates] = await db
    .select({ total: count() })
    .from(recurringTemplate)
    .where(and(eq(recurringTemplate.categoryId, id), eq(recurringTemplate.ownerId, actor.id)));
  if (decideCategoryRemoval((usage?.total ?? 0) + (templates?.total ?? 0)) === "delete") {
    await db.delete(category).where(and(eq(category.id, id), eq(category.ownerId, actor.id)));
  } else {
    await db
      .update(category)
      .set({ archivedAt: new Date() })
      .where(and(eq(category.id, id), eq(category.ownerId, actor.id)));
  }
  revalidatePath("/ajustes/categorias");
  return { ok: true };
}
