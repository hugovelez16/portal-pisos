"use server";

import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { withEvent } from "@/lib/posthog";
import { canCreateLease, canModifyLease } from "@/domain/lease";
import { canBeLeaseHolder } from "@/domain/tenant";
import { findProperty } from "@/features/properties/queries";
import { findTenant } from "@/features/tenants/queries";
import { requireUser } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { lease } from "@/server/db/schema";
import { findLease } from "./queries";
import { formValues, parseLeaseForm, type FieldErrors } from "./schema";

/** `values` devuelve lo escrito: React vacia el formulario tras cada action. */
export type LeaseFormState = { fieldErrors?: FieldErrors; message?: string; values?: Record<string, string> } | null;

const ARCHIVED_MESSAGE = "El inmueble está archivado: desarchívalo para cambiar sus contratos";

function fail(formData: FormData, extra: NonNullable<LeaseFormState>): LeaseFormState {
  return { ...extra, values: formValues(formData) };
}

/** R-ALQ-05, R-ALQ-29: el titular es del usuario y, si es nuevo, no esta archivado. */
async function checkTenant(tenantId: string, keepTenantId?: string): Promise<FieldErrors | null> {
  const found = await findTenant(tenantId);
  if (!found) return { tenantId: "Ese inquilino no existe" };
  if (!canBeLeaseHolder(found) && found.id !== keepTenantId) return { tenantId: "Ese inquilino está archivado" };
  return null;
}

/** R-ALQ-02: el dueño es el usuario de la sesion. R-ALQ-05, R-ALQ-15: inmueble propio y sin archivar. */
export async function createLeaseAction(propertyId: string, _prev: LeaseFormState, formData: FormData): Promise<LeaseFormState> {
  const actor = await requireUser();
  const parsed = parseLeaseForm(formData);
  if (!parsed.ok) return fail(formData, { fieldErrors: parsed.fieldErrors });

  // El inmueble sale de la ruta, no del formulario.
  const found = await findProperty(propertyId);
  if (!found) return fail(formData, { message: "El inmueble no existe" });
  if (!canCreateLease(found)) return fail(formData, { message: ARCHIVED_MESSAGE });
  const tenantProblem = await checkTenant(parsed.data.tenantId);
  if (tenantProblem) return fail(formData, { fieldErrors: tenantProblem });

  await getDb()
    .insert(lease)
    .values({ ...parsed.data, propertyId: found.id, ownerId: actor.id });
  redirect(withEvent(`/inmuebles/${found.id}?pestana=alquiler`, "lease_created"));
}

/** R-ALQ-02: la actualizacion nunca toca `owner_id` ni `propertyId`. R-ALQ-16: archivado es solo lectura. */
export async function updateLeaseAction(id: string, _prev: LeaseFormState, formData: FormData): Promise<LeaseFormState> {
  const actor = await requireUser();
  const current = await findLease(id);
  if (!current) return { message: "El contrato no existe" };
  const parsed = parseLeaseForm(formData);
  if (!parsed.ok) return fail(formData, { fieldErrors: parsed.fieldErrors });

  const owner = await findProperty(current.propertyId);
  if (!owner) return fail(formData, { message: "El inmueble no existe" });
  if (!canModifyLease(owner)) return fail(formData, { message: ARCHIVED_MESSAGE });
  const tenantProblem = await checkTenant(parsed.data.tenantId, current.tenantId);
  if (tenantProblem) return fail(formData, { fieldErrors: tenantProblem });

  await getDb()
    .update(lease)
    .set({ ...parsed.data, propertyId: current.propertyId, updatedAt: new Date() })
    .where(and(eq(lease.id, id), eq(lease.ownerId, actor.id)));
  redirect(`/inmuebles/${current.propertyId}?pestana=alquiler`);
}
