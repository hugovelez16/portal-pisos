"use server";

import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { canArchiveTenant, canUnarchiveTenant } from "@/domain/tenant";
import { requireUser } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { tenant } from "@/server/db/schema";
import { findTenant } from "./queries";
import { formValues, parseTenantForm, type FieldErrors } from "./schema";

/** `values` devuelve lo escrito: React vacia el formulario tras cada action. */
export type TenantFormState = { fieldErrors?: FieldErrors; message?: string; values?: Record<string, string> } | null;

/** R-ALQ-02: el dueño es el usuario de la sesion; el formulario no puede traer `owner_id`. */
export async function createTenantAction(_prev: TenantFormState, formData: FormData): Promise<TenantFormState> {
  const actor = await requireUser();
  const parsed = parseTenantForm(formData);
  if (!parsed.ok) return { fieldErrors: parsed.fieldErrors, values: formValues(formData) };
  await getDb().insert(tenant).values({ ...parsed.data, ownerId: actor.id });
  redirect("/inquilinos");
}

/** R-ALQ-02: la actualizacion nunca toca `owner_id`. R-ALQ-04: el de otro usuario no existe. */
export async function updateTenantAction(id: string, _prev: TenantFormState, formData: FormData): Promise<TenantFormState> {
  const actor = await requireUser();
  const current = await findTenant(id);
  if (!current) return { message: "El inquilino no existe" };
  const parsed = parseTenantForm(formData);
  if (!parsed.ok) return { fieldErrors: parsed.fieldErrors, values: formValues(formData) };
  await getDb()
    .update(tenant)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(and(eq(tenant.id, id), eq(tenant.ownerId, actor.id)));
  redirect("/inquilinos");
}

/** R-ALQ-28: se archiva y conserva sus contratos. */
export async function archiveTenantAction(id: string): Promise<TenantFormState> {
  const actor = await requireUser();
  const current = await findTenant(id);
  if (!current) return { message: "El inquilino no existe" };
  if (!canArchiveTenant(current).ok) return { message: "El inquilino ya está archivado" };
  await getDb()
    .update(tenant)
    .set({ archivedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(tenant.id, id), eq(tenant.ownerId, actor.id)));
  redirect("/inquilinos");
}

/** R-ALQ-29 */
export async function unarchiveTenantAction(id: string): Promise<TenantFormState> {
  const actor = await requireUser();
  const current = await findTenant(id);
  if (!current) return { message: "El inquilino no existe" };
  if (!canUnarchiveTenant(current).ok) return { message: "El inquilino no está archivado" };
  await getDb()
    .update(tenant)
    .set({ archivedAt: null, updatedAt: new Date() })
    .where(and(eq(tenant.id, id), eq(tenant.ownerId, actor.id)));
  redirect("/inquilinos");
}
