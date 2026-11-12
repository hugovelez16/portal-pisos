"use server";

import { and, eq, isNull, or } from "drizzle-orm";
import { redirect } from "next/navigation";
import { categoryMatchesKind, type Kind } from "@/domain/category";
import { validateContractLink } from "@/domain/service-contract";
import { canModifyTransactions } from "@/domain/transaction";
import { requireUser } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { category, serviceContract, transaction } from "@/server/db/schema";
import { findOwnedProperty, findTransaction } from "./queries";
import { formValues, parseTransactionForm, type FieldErrors } from "./schema";

/** `values` devuelve lo escrito: React vacia el formulario tras cada action. */
export type TransactionFormState = {
  fieldErrors?: FieldErrors;
  message?: string;
  values?: Record<string, string>;
} | null;

const ARCHIVED_MESSAGE = "El inmueble está archivado: desarchívalo para cambiar sus movimientos";

function fail(formData: FormData, extra: NonNullable<TransactionFormState>): TransactionFormState {
  return { ...extra, values: formValues(formData) };
}

/**
 * R-MOV-03, R-MOV-14, R-MOV-37: el inmueble y la categoria son del usuario (o base), el
 * inmueble no esta archivado y la categoria es del mismo tipo que el movimiento.
 * `keepCategoryId` permite conservar una categoria archivada al editar (R-MOV-41).
 */
async function checkReferences(
  actorId: string,
  data: { propertyId: string; categoryId: string; kind: Kind; serviceContractId: string | null },
  keepCategoryId?: string,
  leaseId: string | null = null,
): Promise<{ fieldErrors?: FieldErrors; message?: string } | null> {
  const found = await findOwnedProperty(data.propertyId);
  if (!found) return { fieldErrors: { propertyId: "Ese inmueble no existe" } };
  if (!canModifyTransactions(found)) return { message: ARCHIVED_MESSAGE };

  const [cat] = await getDb()
    .select()
    .from(category)
    .where(and(eq(category.id, data.categoryId), or(isNull(category.ownerId), eq(category.ownerId, actorId))))
    .limit(1);
  if (!cat) return { fieldErrors: { categoryId: "Esa categoría no existe" } };
  if (cat.archivedAt && cat.id !== keepCategoryId) return { fieldErrors: { categoryId: "Esa categoría está archivada" } };
  if (!categoryMatchesKind(cat.kind as Kind, data.kind)) {
    return { fieldErrors: { categoryId: "La categoría no es del mismo tipo que el movimiento" } };
  }

  // R-MOV-03, R-MOV-09, R-MOV-10: el contrato de servicio es del usuario y del mismo inmueble.
  // R-MOV-11: un contrato dado de baja se puede enlazar.
  if (data.serviceContractId !== null) {
    const [contract] = await getDb()
      .select({ propertyId: serviceContract.propertyId })
      .from(serviceContract)
      .where(and(eq(serviceContract.id, data.serviceContractId), eq(serviceContract.ownerId, actorId)))
      .limit(1);
    if (!contract) return { fieldErrors: { serviceContractId: "Ese contrato de servicio no existe" } };
    const link = validateContractLink({
      propertyId: data.propertyId,
      leaseId,
      serviceContractId: data.serviceContractId,
      contractPropertyId: contract.propertyId,
    });
    if (link === "both-contracts") return { message: "Un movimiento no puede enlazar un contrato de servicio y uno de alquiler" };
    if (link === "other-property") {
      return { fieldErrors: { serviceContractId: "El contrato de servicio es de otro inmueble" } };
    }
  }
  return null;
}

/** R-MOV-01: el dueño es el usuario de la sesion. Tambien sirve para duplicar (R-MOV-26, R-MOV-27). */
export async function createTransactionAction(_prev: TransactionFormState, formData: FormData): Promise<TransactionFormState> {
  const actor = await requireUser();
  const parsed = parseTransactionForm(formData);
  if (!parsed.ok) return fail(formData, { fieldErrors: parsed.fieldErrors });
  const problem = await checkReferences(actor.id, parsed.data);
  if (problem) return fail(formData, problem);

  const { amount, ...rest } = parsed.data;
  await getDb().insert(transaction).values({ ...rest, amountCents: amount, ownerId: actor.id });
  redirect("/movimientos");
}

/** R-MOV-01: la actualizacion nunca toca `owner_id`. R-MOV-04: el de otro usuario no existe. */
export async function updateTransactionAction(
  id: string,
  _prev: TransactionFormState,
  formData: FormData,
): Promise<TransactionFormState> {
  const actor = await requireUser();
  const current = await findTransaction(id);
  if (!current) return { message: "El movimiento no existe" };
  // R-MOV-15, R-MOV-18: un cobro se edita con sus lineas, no como movimiento suelto.
  if (current.leaseId) return { message: "Un cobro de alquiler se edita desde la pestaña Alquiler del inmueble" };
  const parsed = parseTransactionForm(formData);
  if (!parsed.ok) return fail(formData, { fieldErrors: parsed.fieldErrors });

  // R-MOV-14: ni el inmueble de origen ni el de destino pueden estar archivados.
  const origin = await findOwnedProperty(current.propertyId);
  if (!origin || !canModifyTransactions(origin)) return fail(formData, { message: ARCHIVED_MESSAGE });
  const problem = await checkReferences(actor.id, parsed.data, current.categoryId, current.leaseId);
  if (problem) return fail(formData, problem);

  const { amount, ...rest } = parsed.data;
  await getDb()
    .update(transaction)
    .set({ ...rest, amountCents: amount, updatedAt: new Date() })
    .where(and(eq(transaction.id, id), eq(transaction.ownerId, actor.id)));
  redirect("/movimientos");
}

/** R-MOV-02, R-MOV-04, R-MOV-14 */
export async function deleteTransactionAction(id: string): Promise<TransactionFormState> {
  const actor = await requireUser();
  const current = await findTransaction(id);
  if (!current) return { message: "El movimiento no existe" };
  const origin = await findOwnedProperty(current.propertyId);
  if (!origin || !canModifyTransactions(origin)) return { message: ARCHIVED_MESSAGE };

  await getDb().delete(transaction).where(and(eq(transaction.id, id), eq(transaction.ownerId, actor.id)));
  redirect("/movimientos");
}
