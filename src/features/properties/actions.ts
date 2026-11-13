"use server";

import { and, eq, isNotNull, isNull } from "drizzle-orm";
import { redirect } from "next/navigation";
import { withEvent } from "@/lib/posthog";
import {
  DELETE_BLOCKED_MESSAGE,
  canArchiveProperty,
  canDeleteProperty,
  canEditProperty,
  canUnarchiveProperty,
} from "@/domain/property";
import { requireUser } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { property } from "@/server/db/schema";
import { getPropertyAssociations, getProperty } from "./queries";
import { formValues, parsePropertyForm, type FieldErrors } from "./schema";

/** `values` devuelve lo escrito: React vacia el formulario tras cada action. */
export type PropertyFormState = { fieldErrors?: FieldErrors; message?: string; values?: Record<string, string> } | null;

const DUPLICATE_CADASTRAL = "Ya tienes otro inmueble con esta referencia catastral";

/** R-INM-20: el indice unico (owner_id, cadastral_reference) rechaza el duplicado (23505). */
function isUniqueViolation(error: unknown): boolean {
  let current: unknown = error;
  while (current && typeof current === "object") {
    if ((current as { code?: unknown }).code === "23505") return true;
    current = (current as { cause?: unknown }).cause;
  }
  return false;
}

/** R-INM-02: el dueño es el usuario de la sesion; el formulario no puede traer `owner_id`. */
export async function createPropertyAction(_prev: PropertyFormState, formData: FormData): Promise<PropertyFormState> {
  const actor = await requireUser();
  const parsed = parsePropertyForm(formData);
  if (!parsed.ok) return { fieldErrors: parsed.fieldErrors, values: formValues(formData) };

  let id: string;
  try {
    const [row] = await getDb()
      .insert(property)
      .values({ ...parsed.data, ownerId: actor.id })
      .returning({ id: property.id });
    if (!row) throw new Error("[ERROR] insert de inmueble sin fila devuelta");
    id = row.id;
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { fieldErrors: { cadastralReference: DUPLICATE_CADASTRAL }, values: formValues(formData) };
    }
    throw error;
  }
  redirect(withEvent(`/inmuebles/${id}`, "property_created"));
}

/** R-INM-03: la actualizacion nunca toca `owner_id`. R-INM-23: archivado es solo lectura. */
export async function updatePropertyAction(
  id: string,
  _prev: PropertyFormState,
  formData: FormData,
): Promise<PropertyFormState> {
  const actor = await requireUser();
  const current = await getProperty(id);
  if (!canEditProperty(current)) {
    return { message: "El inmueble está archivado: desarchívalo para editarlo" };
  }
  const parsed = parsePropertyForm(formData);
  if (!parsed.ok) return { fieldErrors: parsed.fieldErrors, values: formValues(formData) };

  try {
    await getDb()
      .update(property)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(and(eq(property.id, id), eq(property.ownerId, actor.id), isNull(property.archivedAt)));
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { fieldErrors: { cadastralReference: DUPLICATE_CADASTRAL }, values: formValues(formData) };
    }
    throw error;
  }
  redirect(`/inmuebles/${id}`);
}

const ARCHIVE_MESSAGES = {
  "already-archived": "El inmueble ya está archivado",
  "active-lease": "Aún no se puede archivar: tiene un contrato de alquiler vigente o futuro",
} as const;

/** R-INM-12, R-INM-13, R-INM-24 */
export async function archivePropertyAction(id: string): Promise<PropertyFormState> {
  const actor = await requireUser();
  const current = await getProperty(id);
  const { hasCurrentOrFutureLease } = await getPropertyAssociations(id);
  const decision = canArchiveProperty({ archivedAt: current.archivedAt, hasCurrentOrFutureLease });
  if (!decision.ok) return { message: ARCHIVE_MESSAGES[decision.reason] };

  await getDb()
    .update(property)
    .set({ archivedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(property.id, id), eq(property.ownerId, actor.id), isNull(property.archivedAt)));
  redirect(`/inmuebles/${id}`);
}

/** R-INM-22 */
export async function unarchivePropertyAction(id: string): Promise<PropertyFormState> {
  const actor = await requireUser();
  const current = await getProperty(id);
  const decision = canUnarchiveProperty(current);
  if (!decision.ok) return { message: "El inmueble no está archivado" };

  await getDb()
    .update(property)
    .set({ archivedAt: null, updatedAt: new Date() })
    .where(and(eq(property.id, id), eq(property.ownerId, actor.id), isNotNull(property.archivedAt)));
  redirect(`/inmuebles/${id}`);
}

/** R-INM-14, R-INM-15, R-INM-16, R-INM-26 */
export async function deletePropertyAction(id: string): Promise<PropertyFormState> {
  const actor = await requireUser();
  await getProperty(id);
  const decision = canDeleteProperty(await getPropertyAssociations(id));
  if (!decision.ok) return { message: DELETE_BLOCKED_MESSAGE };

  await getDb().delete(property).where(and(eq(property.id, id), eq(property.ownerId, actor.id)));
  redirect("/inmuebles");
}
