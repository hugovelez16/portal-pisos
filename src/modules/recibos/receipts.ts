import { and, asc, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { centsToInput } from "@/domain/transaction";
import { formatAddress } from "@/features/properties/format";
import { findCollection } from "@/features/rent-collections/queries";
import { requireUser } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { lease, leaseTenant, property, receipt, receiptIssuer, tenant } from "@/server/db/schema";
import { proposePeriod, type Issuer } from "./formal";
import { proposeSubject } from "./informal";

export type ReceiptRow = typeof receipt.$inferSelect;

/** R-RCB-03, R-RCB-12: los datos para recibos del usuario de la sesion; `null` si aun no los guardo. */
export async function getIssuer(): Promise<Issuer | null> {
  const actor = await requireUser();
  const [row] = await getDb()
    .select({ issuerName: receiptIssuer.issuerName, issuerId: receiptIssuer.issuerId, issuerAddress: receiptIssuer.issuerAddress })
    .from(receiptIssuer)
    .where(eq(receiptIssuer.ownerId, actor.id))
    .limit(1);
  return row ?? null;
}

export type FormalPrefill = { fecha: string; periodo: string; importe: string; concepto: string; paga: string; nifs: string; inmueble: string };

/**
 * R-RCB-05, R-RCB-03, R-RCB-04: valores del formulario formal a partir de un cobro del usuario. Cobro ajeno,
 * inexistente o que no es un cobro es `null`. Todas las consultas filtran por `owner_id`.
 */
export async function findFormalPrefill(transactionId: string): Promise<FormalPrefill | null> {
  const actor = await requireUser();
  const collection = await findCollection(transactionId);
  if (!collection) return null;
  const { transaction: t, lines } = collection;
  const db = getDb();
  const [prop] = await db
    .select()
    .from(property)
    .where(and(eq(property.id, t.propertyId), eq(property.ownerId, actor.id)))
    .limit(1);
  // R-ALQ-17: todos los inquilinos del contrato son pagadores.
  const tenants = t.leaseId
    ? await db
        .select({ name: tenant.name, idNumber: tenant.idNumber })
        .from(leaseTenant)
        .innerJoin(tenant, and(eq(tenant.id, leaseTenant.tenantId), eq(tenant.ownerId, actor.id)))
        .innerJoin(lease, and(eq(lease.id, leaseTenant.leaseId), eq(lease.ownerId, actor.id)))
        .where(and(eq(leaseTenant.leaseId, t.leaseId), eq(leaseTenant.ownerId, actor.id)))
        .orderBy(asc(tenant.name))
    : [];
  return {
    fecha: t.date,
    periodo: proposePeriod(t.date),
    importe: centsToInput(t.amountCents),
    concepto: proposeSubject(t.date, lines),
    paga: tenants.map((x) => x.name).join(", "),
    nifs: tenants.flatMap((x) => (x.idNumber ? [x.idNumber] : [])).join(", "),
    inmueble: prop ? formatAddress(prop) : "",
  };
}

/** R-RCB-24, R-RCB-03: recibos del usuario, del mas reciente al mas antiguo; `address` filtra por inmueble. */
export async function listReceipts(address?: string): Promise<ReceiptRow[]> {
  const actor = await requireUser();
  const where = address ? and(eq(receipt.ownerId, actor.id), eq(receipt.propertyAddress, address)) : eq(receipt.ownerId, actor.id);
  return getDb().select().from(receipt).where(where).orderBy(desc(receipt.number));
}

/** R-RCB-24: direcciones de inmueble distintas entre los recibos del usuario, para el filtro. */
export async function listReceiptAddresses(): Promise<string[]> {
  const actor = await requireUser();
  const rows = await getDb()
    .selectDistinct({ address: receipt.propertyAddress })
    .from(receipt)
    .where(eq(receipt.ownerId, actor.id))
    .orderBy(asc(receipt.propertyAddress));
  return rows.map((r) => r.address);
}

/** R-RCB-03: el recibo de otro usuario, inexistente o con un id mal formado es `null`. */
export async function findReceipt(id: string): Promise<ReceiptRow | null> {
  const actor = await requireUser();
  if (!z.uuid().safeParse(id).success) return null;
  const [row] = await getDb()
    .select()
    .from(receipt)
    .where(and(eq(receipt.id, id), eq(receipt.ownerId, actor.id)))
    .limit(1);
  return row ?? null;
}

/** R-RCB-26: recibos formales de un cobro del usuario. */
export async function listReceiptsForTransaction(transactionId: string): Promise<Array<Pick<ReceiptRow, "id" | "number" | "voidedAt">>> {
  const actor = await requireUser();
  if (!z.uuid().safeParse(transactionId).success) return [];
  return getDb()
    .select({ id: receipt.id, number: receipt.number, voidedAt: receipt.voidedAt })
    .from(receipt)
    .where(and(eq(receipt.transactionId, transactionId), eq(receipt.ownerId, actor.id)))
    .orderBy(asc(receipt.number));
}
