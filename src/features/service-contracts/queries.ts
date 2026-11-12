import { and, asc, count, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { SERVICE_TYPE_LABELS } from "@/lib/labels";
import { requireUser } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { contact, serviceContract, tenant, transaction } from "@/server/db/schema";

export type ServiceContract = typeof serviceContract.$inferSelect;
export type ServiceContractRow = ServiceContract & { tenantName: string | null; contactName: string | null };

/** Hoy como `AAAA-MM-DD` (hora de Espana). */
export function todayIso(): string {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Madrid" });
}

/** R-SRV-04, R-SRV-16, R-SRV-19: contratos del inmueble del usuario, vigentes y dados de baja. */
export async function listServiceContracts(propertyId: string): Promise<ServiceContractRow[]> {
  const actor = await requireUser();
  if (!z.uuid().safeParse(propertyId).success) return [];
  const rows = await getDb()
    .select({ contract: serviceContract, tenantName: tenant.name, contactName: contact.name })
    .from(serviceContract)
    .leftJoin(tenant, and(eq(tenant.id, serviceContract.tenantId), eq(tenant.ownerId, actor.id)))
    .leftJoin(contact, and(eq(contact.id, serviceContract.contactId), eq(contact.ownerId, actor.id)))
    .where(and(eq(serviceContract.propertyId, propertyId), eq(serviceContract.ownerId, actor.id)))
    .orderBy(asc(serviceContract.serviceType), desc(serviceContract.startDate), asc(serviceContract.provider));
  return rows.map((row) => ({ ...row.contract, tenantName: row.tenantName, contactName: row.contactName }));
}

/** R-SRV-04, R-SRV-05: el contrato de otro usuario o inexistente es `null`. */
export async function findServiceContract(id: string): Promise<ServiceContract | null> {
  const actor = await requireUser();
  if (!z.uuid().safeParse(id).success) return null;
  const [row] = await getDb()
    .select()
    .from(serviceContract)
    .where(and(eq(serviceContract.id, id), eq(serviceContract.ownerId, actor.id)))
    .limit(1);
  return row ?? null;
}

/** R-SRV-32: movimientos enlazados a un contrato del usuario. */
export async function countContractTransactions(id: string): Promise<number> {
  const actor = await requireUser();
  const [row] = await getDb()
    .select({ total: count() })
    .from(transaction)
    .where(and(eq(transaction.serviceContractId, id), eq(transaction.ownerId, actor.id)));
  return row?.total ?? 0;
}

/** R-INM-14: contratos de servicio del inmueble, vigentes o no. */
export async function countPropertyServiceContracts(propertyId: string): Promise<number> {
  const actor = await requireUser();
  const [row] = await getDb()
    .select({ total: count() })
    .from(serviceContract)
    .where(and(eq(serviceContract.propertyId, propertyId), eq(serviceContract.ownerId, actor.id)));
  return row?.total ?? 0;
}

/** R-SRV-24: contactos del usuario para el select del formulario. */
export async function listContactOptions(): Promise<{ id: string; label: string }[]> {
  const actor = await requireUser();
  const rows = await getDb()
    .select({ id: contact.id, name: contact.name })
    .from(contact)
    .where(eq(contact.ownerId, actor.id))
    .orderBy(asc(contact.name));
  return rows.map((row) => ({ id: row.id, label: row.name }));
}

export type ContractOption = { id: string; propertyId: string; label: string };

/**
 * R-MOV-09, R-MOV-10: contratos de servicio del usuario para enlazar desde un movimiento. Incluye
 * los dados de baja (R-MOV-11), marcados en la etiqueta.
 */
export async function listContractOptions(): Promise<ContractOption[]> {
  const actor = await requireUser();
  const rows = await getDb()
    .select({
      id: serviceContract.id,
      propertyId: serviceContract.propertyId,
      provider: serviceContract.provider,
      serviceType: serviceContract.serviceType,
      endDate: serviceContract.endDate,
    })
    .from(serviceContract)
    .where(eq(serviceContract.ownerId, actor.id))
    .orderBy(asc(serviceContract.serviceType), asc(serviceContract.provider));
  const today = todayIso();
  return rows.map((row) => {
    const type = SERVICE_TYPE_LABELS[row.serviceType as keyof typeof SERVICE_TYPE_LABELS] ?? row.serviceType;
    const ended = row.endDate !== null && row.endDate < today;
    return { id: row.id, propertyId: row.propertyId, label: `${type} - ${row.provider}${ended ? " (baja)" : ""}` };
  });
}
