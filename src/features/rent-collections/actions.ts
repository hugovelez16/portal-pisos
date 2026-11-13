"use server";

import { and, eq, inArray, isNull } from "drizzle-orm";
import { redirect } from "next/navigation";
import { withEvent } from "@/lib/posthog";
import {
  RENT_CATEGORY_CODE,
  collectionTotal,
  validateCollectionLines,
  validateLeaseProperty,
  validateSourceExpense,
  type CollectionLine,
} from "@/domain/rent-collection";
import { canModifyTransactions } from "@/domain/transaction";
import { findLease } from "@/features/leases/queries";
import { findProperty } from "@/features/properties/queries";
import { requireUser } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { category, rentCollectionLine, transaction } from "@/server/db/schema";
import { parseOccurrenceFields } from "@/features/recurring/schema";
import { claimOccurrence } from "@/features/recurring/state";
import { todayInSpain } from "@/features/transactions/options";
import { findCollection } from "./queries";
import { parseCollectionForm, type CollectionInput, type FieldErrors } from "./schema";

export type CollectionFormState = { fieldErrors?: FieldErrors; message?: string } | null;

const ARCHIVED_MESSAGE = "El inmueble está archivado: desarchívalo para cambiar sus movimientos";
const NO_LEASE_MESSAGE = "El contrato no existe";

class ClaimError extends Error {}

type Prepared = { error: NonNullable<CollectionFormState> } | { categoryId: string; lines: CollectionLine[] };

/**
 * Comprobaciones comunes de alta y edicion. R-MOV-03, R-MOV-14: inmueble propio y sin archivar.
 * R-MOV-10: contrato propio del mismo inmueble. R-MOV-16, R-MOV-17, R-MOV-35: forma de las lineas.
 * R-MOV-19, R-MOV-03: facturas de origen propias, gastos y del mismo inmueble. R-MOV-38: categoria `rent`.
 */
async function prepare(actorId: string, propertyId: string, leaseId: string, data: CollectionInput): Promise<Prepared> {
  const owner = await findProperty(propertyId);
  if (!owner) return { error: { message: "El inmueble no existe" } };
  if (!canModifyTransactions(owner)) return { error: { message: ARCHIVED_MESSAGE } };
  const lease = await findLease(leaseId);
  if (!lease || validateLeaseProperty(lease, owner.id) !== null) return { error: { message: NO_LEASE_MESSAGE } };

  const lines: CollectionLine[] = [
    { lineType: "baseRent", amountCents: data.baseAmountCents, serviceType: null, sourceExpenseId: null },
    ...data.lines.map((line) => ({
      lineType: "passThrough" as const,
      amountCents: line.amountCents,
      serviceType: line.serviceType,
      sourceExpenseId: line.sourceExpenseId,
    })),
  ];
  // R-MOV-35: cada suministro repercutido esta en `passThroughServiceTypes` del contrato.
  const fieldErrors: FieldErrors = {};
  data.lines.forEach((line, index) => {
    if (!lease.passThroughServiceTypes.includes(line.serviceType)) {
      fieldErrors[`line.${index}.serviceType`] = "El contrato no repercute este suministro";
    }
  });
  if (Object.keys(fieldErrors).length === 0) {
    const problem = validateCollectionLines(lines, lease.passThroughServiceTypes);
    if (problem) return { error: { message: "El cobro no tiene un formato válido" } };
  }

  const sourceIds = [...new Set(data.lines.flatMap((line) => (line.sourceExpenseId ? [line.sourceExpenseId] : [])))];
  if (sourceIds.length > 0) {
    const found = await getDb()
      .select({ id: transaction.id, kind: transaction.kind, propertyId: transaction.propertyId })
      .from(transaction)
      .where(and(inArray(transaction.id, sourceIds), eq(transaction.ownerId, actorId)));
    const byId = new Map(found.map((row) => [row.id, row]));
    data.lines.forEach((line, index) => {
      if (!line.sourceExpenseId) return;
      const expense = byId.get(line.sourceExpenseId);
      if (!expense) fieldErrors[`line.${index}.sourceExpenseId`] = "Esa factura no existe";
      else if (validateSourceExpense(expense, owner.id) !== null) {
        fieldErrors[`line.${index}.sourceExpenseId`] = "La factura debe ser un gasto del mismo inmueble";
      }
    });
  }
  if (Object.keys(fieldErrors).length > 0) return { error: { fieldErrors } };

  const [rent] = await getDb()
    .select({ id: category.id })
    .from(category)
    .where(and(eq(category.code, RENT_CATEGORY_CODE), isNull(category.ownerId)))
    .limit(1);
  if (!rent) return { error: { message: "Falta la categoría Alquiler" } };
  return { categoryId: rent.id, lines };
}

function lineValues(transactionId: string, lines: CollectionLine[]) {
  return lines.map((line, position) => ({ ...line, transactionId, position }));
}

/** R-MOV-01: el dueño es el usuario de la sesion. R-MOV-15, R-MOV-18: ingreso con `leaseId` y total = suma de lineas. */
export async function createCollectionAction(
  propertyId: string,
  leaseId: string,
  _prev: CollectionFormState,
  formData: FormData,
): Promise<CollectionFormState> {
  const actor = await requireUser();
  const parsed = parseCollectionForm(formData);
  if (!parsed.ok) return { fieldErrors: parsed.fieldErrors };
  const prepared = await prepare(actor.id, propertyId, leaseId, parsed.data);
  if ("error" in prepared) return prepared.error;

  const occurrence = parseOccurrenceFields(formData);
  try {
    await getDb().transaction(async (tx) => {
      // R-REC-22, R-REC-24: confirmar una plantilla de alquiler avanza su `nextDate` con el alta.
      if (occurrence !== null) {
        const claim = await claimOccurrence(tx, actor.id, occurrence, todayInSpain());
        if (!claim.ok) throw new ClaimError(claim.message);
        if (claim.template.leaseId !== leaseId) throw new ClaimError("La plantilla es de otro contrato");
      }
      const [created] = await tx
        .insert(transaction)
        .values({
          ownerId: actor.id,
          propertyId,
          kind: "income",
          date: parsed.data.date,
          amountCents: collectionTotal(prepared.lines),
          categoryId: prepared.categoryId,
          leaseId,
          receiptUrl: parsed.data.receiptUrl,
          notes: parsed.data.notes,
        })
        .returning({ id: transaction.id });
      await tx.insert(rentCollectionLine).values(lineValues(created!.id, prepared.lines));
    });
  } catch (error) {
    if (error instanceof ClaimError) return { message: error.message };
    throw error;
  }
  redirect(withEvent(`/inmuebles/${propertyId}?pestana=movimientos`, "rent_collection_created"));
}

/** R-MOV-01: la actualizacion nunca toca `owner_id`, inmueble ni contrato. R-MOV-04: el de otro usuario no existe. */
export async function updateCollectionAction(
  id: string,
  _prev: CollectionFormState,
  formData: FormData,
): Promise<CollectionFormState> {
  const actor = await requireUser();
  const current = await findCollection(id);
  if (!current?.transaction.leaseId) return { message: "El cobro no existe" };
  const parsed = parseCollectionForm(formData);
  if (!parsed.ok) return { fieldErrors: parsed.fieldErrors };
  const { propertyId, leaseId } = current.transaction;
  const prepared = await prepare(actor.id, propertyId, leaseId!, parsed.data);
  if ("error" in prepared) return prepared.error;

  await getDb().transaction(async (tx) => {
    await tx
      .update(transaction)
      .set({
        date: parsed.data.date,
        amountCents: collectionTotal(prepared.lines),
        receiptUrl: parsed.data.receiptUrl,
        notes: parsed.data.notes,
        updatedAt: new Date(),
      })
      .where(and(eq(transaction.id, id), eq(transaction.ownerId, actor.id)));
    await tx.delete(rentCollectionLine).where(eq(rentCollectionLine.transactionId, id));
    await tx.insert(rentCollectionLine).values(lineValues(id, prepared.lines));
  });
  redirect(`/inmuebles/${propertyId}?pestana=movimientos`);
}
