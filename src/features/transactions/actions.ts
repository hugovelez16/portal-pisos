"use server";

import { and, eq, isNull, or } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { withEvent } from "@/lib/posthog";
import { categoryMatchesKind, type Kind } from "@/domain/category";
import { validateContractLink } from "@/domain/service-contract";
import { canModifyTransactions } from "@/domain/transaction";
import { requireUser } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { category, lease, serviceContract, transaction } from "@/server/db/schema";
import { parseOccurrenceFields } from "@/features/recurring/schema";
import { claimOccurrence } from "@/features/recurring/state";
import { todayInSpain } from "./options";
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
  const leaseId = formData.get("leaseId");
  return { ...extra, values: { ...formValues(formData), ...(typeof leaseId === "string" && leaseId ? { leaseId } : {}) } };
}

/** R-MOV-42: el contrato de alquiler elegido en el alta; `leaseId` no forma parte de `transactionSchema`. */
function readLeaseId(formData: FormData): string | null {
  const value = formData.get("leaseId");
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}

/**
 * R-MOV-44, R-MOV-03, R-MOV-10: un contrato de alquiler solo se vincula en un ingreso y debe ser
 * del usuario y del mismo inmueble; un contrato ajeno se trata como inexistente.
 */
async function checkLease(
  actorId: string,
  data: { propertyId: string; kind: Kind },
  leaseId: string,
): Promise<{ message: string } | null> {
  if (data.kind !== "income") return { message: "Un gasto no se puede vincular a un contrato de alquiler" };
  const missing = { message: "Ese contrato de alquiler no existe" };
  if (!z.uuid().safeParse(leaseId).success) return missing;
  const [row] = await getDb()
    .select({ propertyId: lease.propertyId })
    .from(lease)
    .where(and(eq(lease.id, leaseId), eq(lease.ownerId, actorId)))
    .limit(1);
  if (!row) return missing;
  if (row.propertyId !== data.propertyId) return { message: "El contrato de alquiler es de otro inmueble" };
  return null;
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

class ClaimError extends Error {}

/**
 * R-MOV-01: el dueño es el usuario de la sesion. Tambien sirve para duplicar (R-MOV-26, R-MOV-27)
 * y para confirmar una plantilla recurrente (R-REC-21, R-REC-22): con los campos ocultos de la
 * ocurrencia, el alta y el avance de `nextDate` van en la misma transaccion.
 */
export async function createTransactionAction(_prev: TransactionFormState, formData: FormData): Promise<TransactionFormState> {
  const actor = await requireUser();
  const parsed = parseTransactionForm(formData);
  if (!parsed.ok) return fail(formData, { fieldErrors: parsed.fieldErrors });
  const leaseId = readLeaseId(formData);
  const problem = await checkReferences(actor.id, parsed.data, undefined, leaseId);
  if (problem) return fail(formData, problem);

  // R-MOV-44, R-MOV-15: con un contrato de alquiler no se crea nada aqui; el cobro lo crea con sus lineas.
  if (leaseId !== null) {
    const leaseProblem = await checkLease(actor.id, parsed.data, leaseId);
    if (leaseProblem) return fail(formData, leaseProblem);
    const query = new URLSearchParams({ fecha: parsed.data.date });
    if (parsed.data.notes) query.set("notas", parsed.data.notes);
    redirect(`/inmuebles/${parsed.data.propertyId}/alquiler/${leaseId}/cobro/nuevo?${query}`);
  }

  const { amount, ...rest } = parsed.data;
  const values = { ...rest, amountCents: amount, ownerId: actor.id };
  const occurrence = parseOccurrenceFields(formData);
  const kind = parsed.data.kind;
  if (occurrence === null) {
    await getDb().insert(transaction).values(values);
    // El campo oculto `source` solo lo pone el formulario de duplicar; cualquier otro valor cuenta como manual.
    const source = formData.get("source") === "duplicate" ? "duplicate" : "manual";
    redirect(withEvent("/movimientos", "transaction_created", { kind, source }));
  }
  try {
    await getDb().transaction(async (tx) => {
      const claim = await claimOccurrence(tx, actor.id, occurrence, todayInSpain());
      if (!claim.ok) throw new ClaimError(claim.message);
      // R-REC-24: la plantilla de alquiler se confirma como cobro, con su linea de renta base.
      if (claim.template.leaseId) throw new ClaimError("Esta plantilla se confirma como cobro de alquiler");
      await tx.insert(transaction).values(values);
    });
  } catch (error) {
    if (error instanceof ClaimError) return fail(formData, { message: error.message });
    throw error;
  }
  redirect(withEvent("/movimientos", "transaction_created", { kind, source: "recurring" }));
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
