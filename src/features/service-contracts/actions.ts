"use server";

import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { canBeLeaseHolder } from "@/domain/tenant";
import {
  canCreateServiceContract,
  canDeleteServiceContract,
  canModifyServiceContract,
} from "@/domain/service-contract";
import { findProperty } from "@/features/properties/queries";
import { findTenant } from "@/features/tenants/queries";
import { requireUser } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { contact, serviceContract } from "@/server/db/schema";
import { countContractTransactions, findServiceContract, todayIso } from "./queries";
import { formValues, parseServiceContractForm, type FieldErrors } from "./schema";

/** `values` devuelve lo escrito: React vacia el formulario tras cada action. */
export type ServiceContractFormState = {
  fieldErrors?: FieldErrors;
  message?: string;
  values?: Record<string, string>;
} | null;

const ARCHIVED_MESSAGE = "El inmueble está archivado: desarchívalo para cambiar sus contratos de servicio";

function fail(formData: FormData, extra: NonNullable<ServiceContractFormState>): ServiceContractFormState {
  return { ...extra, values: formValues(formData) };
}

/** R-SRV-24, R-SRV-25: contacto e inquilino son del usuario; el inquilino de un contrato nuevo no esta archivado. */
async function checkReferences(
  actorId: string,
  data: { tenantId: string | null; contactId: string | null },
  keepTenantId?: string | null,
): Promise<FieldErrors | null> {
  if (data.tenantId !== null) {
    const found = await findTenant(data.tenantId);
    if (!found) return { tenantId: "Ese inquilino no existe" };
    if (!canBeLeaseHolder(found) && found.id !== keepTenantId) return { tenantId: "Ese inquilino está archivado" };
  }
  if (data.contactId !== null) {
    const [found] = await getDb()
      .select({ id: contact.id })
      .from(contact)
      .where(and(eq(contact.id, data.contactId), eq(contact.ownerId, actorId)))
      .limit(1);
    if (!found) return { contactId: "Ese contacto no existe" };
  }
  return null;
}

/** R-SRV-02: el dueño es el usuario de la sesion. R-SRV-06, R-SRV-20: inmueble propio y sin archivar. */
export async function createServiceContractAction(
  propertyId: string,
  _prev: ServiceContractFormState,
  formData: FormData,
): Promise<ServiceContractFormState> {
  const actor = await requireUser();
  const parsed = parseServiceContractForm(formData);
  if (!parsed.ok) return fail(formData, { fieldErrors: parsed.fieldErrors });

  // El inmueble sale de la ruta, no del formulario.
  const found = await findProperty(propertyId);
  if (!found) return fail(formData, { message: "El inmueble no existe" });
  if (!canCreateServiceContract(found)) return fail(formData, { message: ARCHIVED_MESSAGE });
  const problem = await checkReferences(actor.id, parsed.data);
  if (problem) return fail(formData, { fieldErrors: problem });

  await getDb()
    .insert(serviceContract)
    .values({ ...parsed.data, propertyId: found.id, ownerId: actor.id });
  redirect(`/inmuebles/${found.id}?pestana=servicios`);
}

/** R-SRV-03, R-SRV-29: la actualizacion nunca toca `owner_id` ni `propertyId`. R-SRV-31: archivado es solo lectura. */
export async function updateServiceContractAction(
  id: string,
  _prev: ServiceContractFormState,
  formData: FormData,
): Promise<ServiceContractFormState> {
  const actor = await requireUser();
  const current = await findServiceContract(id);
  if (!current) return { message: "El contrato no existe" };
  const parsed = parseServiceContractForm(formData);
  if (!parsed.ok) return fail(formData, { fieldErrors: parsed.fieldErrors });

  const owner = await findProperty(current.propertyId);
  if (!owner) return fail(formData, { message: "El inmueble no existe" });
  if (!canModifyServiceContract(owner)) return fail(formData, { message: ARCHIVED_MESSAGE });
  const problem = await checkReferences(actor.id, parsed.data, current.tenantId);
  if (problem) return fail(formData, { fieldErrors: problem });

  await getDb()
    .update(serviceContract)
    .set({ ...parsed.data, propertyId: current.propertyId, updatedAt: new Date() })
    .where(and(eq(serviceContract.id, id), eq(serviceContract.ownerId, actor.id)));
  redirect(`/inmuebles/${current.propertyId}?pestana=servicios`);
}

/** R-SRV-17: dar de baja es poner `endDate` (hoy por defecto). No toca los movimientos enlazados. */
export async function terminateServiceContractAction(id: string): Promise<ServiceContractFormState> {
  const actor = await requireUser();
  const current = await findServiceContract(id);
  if (!current) return { message: "El contrato no existe" };
  const owner = await findProperty(current.propertyId);
  if (!owner || !canModifyServiceContract(owner)) return { message: ARCHIVED_MESSAGE };

  const endDate = todayIso();
  // R-SRV-15: la baja no es anterior al alta.
  if (current.startDate !== null && endDate < current.startDate) {
    return { message: "La fecha de baja no puede ser anterior a la de alta" };
  }
  await getDb()
    .update(serviceContract)
    .set({ endDate, updatedAt: new Date() })
    .where(and(eq(serviceContract.id, id), eq(serviceContract.ownerId, actor.id)));
  revalidatePath(`/inmuebles/${current.propertyId}`);
  return null;
}

/** R-SRV-04, R-SRV-31, R-SRV-32, R-SRV-33 */
export async function deleteServiceContractAction(id: string): Promise<ServiceContractFormState> {
  const actor = await requireUser();
  const current = await findServiceContract(id);
  if (!current) return { message: "El contrato no existe" };
  const owner = await findProperty(current.propertyId);
  if (!owner || !canModifyServiceContract(owner)) return { message: ARCHIVED_MESSAGE };
  const decision = canDeleteServiceContract({ linkedTransactions: await countContractTransactions(id) });
  if (!decision.ok) {
    return { message: "Este contrato tiene movimientos enlazados y no se puede borrar. Puedes darlo de baja." };
  }

  await getDb().delete(serviceContract).where(and(eq(serviceContract.id, id), eq(serviceContract.ownerId, actor.id)));
  revalidatePath(`/inmuebles/${current.propertyId}`);
  return null;
}
