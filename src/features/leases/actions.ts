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
import { lease, leaseTenant } from "@/server/db/schema";
import { findLease } from "./queries";
import { formValues, parseLeaseForm, type FieldErrors } from "./schema";

/** `values` devuelve lo escrito: React vacia el formulario tras cada action. */
export type LeaseFormState = { fieldErrors?: FieldErrors; message?: string; values?: Record<string, string> } | null;

const ARCHIVED_MESSAGE = "El inmueble está archivado: desarchívalo para cambiar sus contratos";

function fail(formData: FormData, extra: NonNullable<LeaseFormState>): LeaseFormState {
  return { ...extra, values: formValues(formData) };
}

/** R-ALQ-05, R-ALQ-29: cada inquilino es del usuario y, si es nuevo en el contrato, no esta archivado. */
async function checkTenants(tenantIds: string[], keepTenantIds: string[] = []): Promise<FieldErrors | null> {
  for (const id of tenantIds) {
    const found = await findTenant(id);
    if (!found) return { tenantIds: "Ese inquilino no existe" };
    if (!canBeLeaseHolder(found) && !keepTenantIds.includes(found.id)) return { tenantIds: "Ese inquilino está archivado" };
  }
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
  const tenantProblem = await checkTenants(parsed.data.tenantIds);
  if (tenantProblem) return fail(formData, { fieldErrors: tenantProblem });

  const { tenantIds, ...values } = parsed.data;
  await getDb().transaction(async (tx) => {
    const [created] = await tx
      .insert(lease)
      .values({ ...values, propertyId: found.id, ownerId: actor.id })
      .returning({ id: lease.id });
    await tx.insert(leaseTenant).values(tenantIds.map((tenantId) => ({ leaseId: created!.id, tenantId, ownerId: actor.id })));
  });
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
  const tenantProblem = await checkTenants(parsed.data.tenantIds, current.tenantIds);
  if (tenantProblem) return fail(formData, { fieldErrors: tenantProblem });

  const { tenantIds, ...values } = parsed.data;
  await getDb().transaction(async (tx) => {
    await tx
      .update(lease)
      .set({ ...values, propertyId: current.propertyId, updatedAt: new Date() })
      .where(and(eq(lease.id, id), eq(lease.ownerId, actor.id)));
    await tx.delete(leaseTenant).where(and(eq(leaseTenant.leaseId, id), eq(leaseTenant.ownerId, actor.id)));
    await tx.insert(leaseTenant).values(tenantIds.map((tenantId) => ({ leaseId: id, tenantId, ownerId: actor.id })));
  });
  redirect(`/inmuebles/${current.propertyId}?pestana=alquiler`);
}
