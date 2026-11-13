"use server";

import { and, eq, isNull, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { withEvent } from "@/lib/posthog";
import { categoryMatchesKind, type Kind } from "@/domain/category";
import { nextDateAfterEdit, validateLeaseTemplate } from "@/domain/recurring";
import { RENT_CATEGORY_CODE } from "@/domain/rent-collection";
import { canModifyTransactions } from "@/domain/transaction";
import { findLease } from "@/features/leases/queries";
import { findOwnedProperty } from "@/features/transactions/queries";
import { todayInSpain } from "@/features/transactions/options";
import { requireUser } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { category, recurringTemplate, serviceContract } from "@/server/db/schema";
import { occurrenceSchema, parseTemplateForm, templateValues, type TemplateFieldErrors, type TemplateInput } from "./schema";
import { claimOccurrence, selectTemplate, type TemplateRow } from "./state";

export type TemplateFormState = {
  fieldErrors?: TemplateFieldErrors;
  message?: string;
  values?: Record<string, string>;
} | null;

export type TemplateActionState = { message?: string } | null;

const ARCHIVED_MESSAGE = "El inmueble está archivado: desarchívalo para cambiar sus plantillas";
const LIST_PATH = "/movimientos/recurrentes";

type Prepared = { error: NonNullable<TemplateFormState> } | { values: TemplateInput & { amount: number | null } };

/**
 * R-REC-03, R-REC-26: inmueble propio y sin archivar. R-REC-11: contrato propio del mismo inmueble.
 * R-REC-12: con `leaseId`, ingreso mensual de la categoria `rent` y sin importe. R-REC-05, R-REC-06:
 * en el resto, importe obligatorio y categoria propia o base, del mismo tipo y sin archivar
 * (`keepCategoryId` conserva la archivada que ya tenia la plantilla).
 */
async function prepare(actorId: string, data: TemplateInput, keepCategoryId?: string): Promise<Prepared> {
  const owner = await findOwnedProperty(data.propertyId);
  if (!owner) return { error: { fieldErrors: { propertyId: "Ese inmueble no existe" } } };
  if (!canModifyTransactions(owner)) return { error: { message: ARCHIVED_MESSAGE } };
  const db = getDb();

  if (data.leaseId !== null) {
    const found = await findLease(data.leaseId);
    if (!found || found.propertyId !== owner.id) return { error: { message: "El contrato de alquiler no existe" } };
    const [rent] = await db
      .select({ id: category.id, code: category.code })
      .from(category)
      .where(and(eq(category.code, RENT_CATEGORY_CODE), isNull(category.ownerId)))
      .limit(1);
    if (!rent) return { error: { message: "Falta la categoría Alquiler" } };
    const values = { ...data, kind: "income" as const, periodicity: "monthly" as const, categoryId: rent.id, amount: null, serviceContractId: null };
    if (validateLeaseTemplate({ ...values, categoryCode: rent.code, amountCents: null }) !== null) {
      return { error: { message: "La plantilla de alquiler no es válida" } };
    }
    return { values };
  }

  if (data.amount === null) return { error: { fieldErrors: { amount: "Indica el importe" } } };
  const [cat] = await db
    .select()
    .from(category)
    .where(and(eq(category.id, data.categoryId), or(isNull(category.ownerId), eq(category.ownerId, actorId))))
    .limit(1);
  if (!cat) return { error: { fieldErrors: { categoryId: "Esa categoría no existe" } } };
  if (cat.archivedAt && cat.id !== keepCategoryId) return { error: { fieldErrors: { categoryId: "Esa categoría está archivada" } } };
  if (!categoryMatchesKind(cat.kind as Kind, data.kind)) {
    return { error: { fieldErrors: { categoryId: "La categoría no es del mismo tipo que la plantilla" } } };
  }
  if (data.serviceContractId !== null) {
    const [contract] = await db
      .select({ propertyId: serviceContract.propertyId })
      .from(serviceContract)
      .where(and(eq(serviceContract.id, data.serviceContractId), eq(serviceContract.ownerId, actorId)))
      .limit(1);
    if (!contract) return { error: { fieldErrors: { serviceContractId: "Ese contrato de servicio no existe" } } };
    if (contract.propertyId !== owner.id) {
      return { error: { fieldErrors: { serviceContractId: "El contrato de servicio es de otro inmueble" } } };
    }
  }
  return { values: { ...data, amount: data.amount } };
}

function columns(values: TemplateInput & { amount: number | null }) {
  const { amount, ...rest } = values;
  return { ...rest, amountCents: amount };
}

/** R-REC-01: el dueño es el usuario de la sesion. R-REC-15: `nextDate` empieza en `startDate`. */
export async function createTemplateAction(_prev: TemplateFormState, formData: FormData): Promise<TemplateFormState> {
  const actor = await requireUser();
  const parsed = parseTemplateForm(formData);
  if (!parsed.ok) return { fieldErrors: parsed.fieldErrors, values: templateValues(formData) };
  const prepared = await prepare(actor.id, parsed.data);
  if ("error" in prepared) return { ...prepared.error, values: templateValues(formData) };

  await getDb()
    .insert(recurringTemplate)
    .values({ ...columns(prepared.values), ownerId: actor.id, nextDate: prepared.values.startDate });
  const { leaseId, serviceContractId } = prepared.values;
  const origin = leaseId ? "lease" : serviceContractId ? "service_contract" : "own";
  redirect(withEvent(LIST_PATH, "recurring_template_created", { origin }));
}

/** Plantilla propia y de un inmueble sin archivar (R-REC-04, R-REC-26). */
async function editable(actorId: string, id: string): Promise<{ row: TemplateRow } | { message: string }> {
  if (!occurrenceSchema.shape.templateId.safeParse(id).success) return { message: "La plantilla no existe" };
  const row = await selectTemplate(getDb(), actorId, id);
  if (!row) return { message: "La plantilla no existe" };
  if (row.propertyArchived) return { message: ARCHIVED_MESSAGE };
  return { row };
}

/**
 * R-REC-01: nunca toca `owner_id`. El inmueble y el contrato de alquiler no cambian tras el alta.
 * R-REC-16: `nextDate` pasa a la primera ocurrencia de la serie nueva igual o posterior a la anterior.
 */
export async function updateTemplateAction(id: string, _prev: TemplateFormState, formData: FormData): Promise<TemplateFormState> {
  const actor = await requireUser();
  const current = await editable(actor.id, id);
  if ("message" in current) return { message: current.message, values: templateValues(formData) };
  const parsed = parseTemplateForm(formData);
  if (!parsed.ok) return { fieldErrors: parsed.fieldErrors, values: templateValues(formData) };
  const data = { ...parsed.data, propertyId: current.row.propertyId, leaseId: current.row.leaseId };
  const prepared = await prepare(actor.id, data, current.row.categoryId);
  if ("error" in prepared) return { ...prepared.error, values: templateValues(formData) };

  const nextDate = nextDateAfterEdit(prepared.values, current.row.nextDate);
  await getDb()
    .update(recurringTemplate)
    .set({ ...columns(prepared.values), nextDate, updatedAt: new Date() })
    .where(and(eq(recurringTemplate.id, id), eq(recurringTemplate.ownerId, actor.id)));
  redirect(LIST_PATH);
}

/** R-REC-25: pausar o reanudar no cambia `nextDate`. */
export async function togglePauseAction(id: string): Promise<TemplateActionState> {
  const actor = await requireUser();
  const current = await editable(actor.id, id);
  if ("message" in current) return { message: current.message };
  await getDb()
    .update(recurringTemplate)
    .set({ paused: !current.row.paused, updatedAt: new Date() })
    .where(and(eq(recurringTemplate.id, id), eq(recurringTemplate.ownerId, actor.id)));
  revalidatePath(LIST_PATH);
  return null;
}

/** R-REC-29: borrar la plantilla no toca los movimientos que ya creo. */
export async function deleteTemplateAction(id: string): Promise<TemplateActionState> {
  const actor = await requireUser();
  const current = await editable(actor.id, id);
  if ("message" in current) return { message: current.message };
  await getDb().delete(recurringTemplate).where(and(eq(recurringTemplate.id, id), eq(recurringTemplate.ownerId, actor.id)));
  revalidatePath(LIST_PATH);
  return null;
}

/** R-REC-23: omitir avanza `nextDate` sin crear movimiento. R-REC-18: solo la pendiente mas antigua. */
export async function skipOccurrenceAction(templateId: string, date: string): Promise<TemplateActionState> {
  const actor = await requireUser();
  const occurrence = occurrenceSchema.safeParse({ templateId, date });
  if (!occurrence.success) return { message: "La plantilla no existe" };
  const result = await getDb().transaction((tx) => claimOccurrence(tx, actor.id, occurrence.data, todayInSpain()));
  if (!result.ok) return { message: result.message };
  revalidatePath("/panel");
  revalidatePath("/movimientos");
  return null;
}
