import { and, desc, eq, gte, lte, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { requireUser } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { category, lease, leaseTenant, property, serviceContract, tenant, transaction } from "@/server/db/schema";
import type { TransactionCsvRow } from "@/domain/transaction-csv";
import { SERVICE_TYPE_LABELS } from "@/lib/labels";
import type { TransactionFilters } from "./schema";

export type Transaction = typeof transaction.$inferSelect;
export type TransactionRow = Transaction & { propertyAlias: string; categoryName: string; propertyArchived: boolean };

function filterConditions(ownerId: string, filters: TransactionFilters): SQL[] {
  const conditions: SQL[] = [eq(transaction.ownerId, ownerId)];
  if (filters.inmueble) conditions.push(eq(transaction.propertyId, filters.inmueble));
  if (filters.categoria) conditions.push(eq(transaction.categoryId, filters.categoria));
  if (filters.tipo) conditions.push(eq(transaction.kind, filters.tipo));
  if (filters.desde) conditions.push(gte(transaction.date, filters.desde));
  if (filters.hasta) conditions.push(lte(transaction.date, filters.hasta));
  return conditions;
}

/** R-MOV-02: toda lectura filtra por el `owner_id` de la sesion; nunca llega del cliente. */
export async function listTransactions(
  filters: TransactionFilters & { limit?: number } = {},
): Promise<TransactionRow[]> {
  const actor = await requireUser();
  const conditions = filterConditions(actor.id, filters);

  const rows = await getDb()
    .select({
      transaction,
      propertyAlias: property.alias,
      propertyArchived: property.archivedAt,
      categoryName: category.name,
    })
    .from(transaction)
    .innerJoin(property, and(eq(property.id, transaction.propertyId), eq(property.ownerId, actor.id)))
    .innerJoin(category, eq(category.id, transaction.categoryId))
    .where(and(...conditions))
    .orderBy(desc(transaction.date), desc(transaction.createdAt))
    .limit(filters.limit ?? 500);
  return rows.map((row) => ({
    ...row.transaction,
    propertyAlias: row.propertyAlias,
    categoryName: row.categoryName,
    propertyArchived: row.propertyArchived !== null,
  }));
}

/** R-MOV-02, R-MOV-04: el movimiento de otro usuario o inexistente es `null`. */
export async function findTransaction(id: string): Promise<Transaction | null> {
  const actor = await requireUser();
  if (!z.uuid().safeParse(id).success) return null;
  const [row] = await getDb()
    .select()
    .from(transaction)
    .where(and(eq(transaction.id, id), eq(transaction.ownerId, actor.id)))
    .limit(1);
  return row ?? null;
}

export type TransactionDetail = {
  transaction: Transaction;
  propertyAlias: string;
  propertyArchived: boolean;
  categoryName: string;
  contractLabel: string | null;
  tenantName: string | null;
};

/** R-MOV-04: detalle con lo relacionado; el movimiento de otro usuario o inexistente es `null`. Todo join filtra por dueño. */
export async function findTransactionDetail(id: string): Promise<TransactionDetail | null> {
  const actor = await requireUser();
  if (!z.uuid().safeParse(id).success) return null;
  const [row] = await getDb()
    .select({
      transaction,
      propertyAlias: property.alias,
      propertyArchivedAt: property.archivedAt,
      categoryName: category.name,
      serviceType: serviceContract.serviceType,
      provider: serviceContract.provider,
      // R-ALQ-17: todos los inquilinos del contrato, por `owner_id`.
      tenantName: sql<string | null>`(select string_agg(${tenant.name}, ', ' order by ${tenant.name}) from ${leaseTenant} inner join ${tenant} on ${tenant.id} = ${leaseTenant.tenantId} where ${leaseTenant.leaseId} = ${transaction.leaseId} and ${leaseTenant.ownerId} = ${actor.id} and ${tenant.ownerId} = ${actor.id})`,
    })
    .from(transaction)
    .innerJoin(property, and(eq(property.id, transaction.propertyId), eq(property.ownerId, actor.id)))
    .innerJoin(category, eq(category.id, transaction.categoryId))
    .leftJoin(serviceContract, and(eq(serviceContract.id, transaction.serviceContractId), eq(serviceContract.ownerId, actor.id)))
    .where(and(eq(transaction.id, id), eq(transaction.ownerId, actor.id)))
    .limit(1);
  if (!row) return null;
  const type = row.serviceType ? (SERVICE_TYPE_LABELS[row.serviceType as keyof typeof SERVICE_TYPE_LABELS] ?? row.serviceType) : null;
  return {
    transaction: row.transaction,
    propertyAlias: row.propertyAlias,
    propertyArchived: row.propertyArchivedAt !== null,
    categoryName: row.categoryName,
    contractLabel: type ? `${type} - ${row.provider}` : null,
    tenantName: row.tenantName,
  };
}

/** R-MOV-03: el inmueble de otro usuario o inexistente es `null`. */
export async function findOwnedProperty(id: string) {
  const actor = await requireUser();
  if (!z.uuid().safeParse(id).success) return null;
  const [row] = await getDb()
    .select()
    .from(property)
    .where(and(eq(property.id, id), eq(property.ownerId, actor.id)))
    .limit(1);
  return row ?? null;
}

/**
 * R-MOV-32, R-MOV-02: todos los movimientos del filtro activo (sin tope de filas) para el CSV.
 * El `owner_id` sale de la sesion y tambien limita los contratos enlazados.
 */
export async function listTransactionsForCsv(filters: TransactionFilters): Promise<TransactionCsvRow[]> {
  const actor = await requireUser();
  const rows = await getDb()
    .select({
      transaction,
      propertyAlias: property.alias,
      categoryName: category.name,
      serviceType: serviceContract.serviceType,
      provider: serviceContract.provider,
      // R-ALQ-17: todos los inquilinos del contrato, por `owner_id`.
      tenantName: sql<string | null>`(select string_agg(${tenant.name}, ', ' order by ${tenant.name}) from ${leaseTenant} inner join ${tenant} on ${tenant.id} = ${leaseTenant.tenantId} where ${leaseTenant.leaseId} = ${lease.id} and ${leaseTenant.ownerId} = ${actor.id} and ${tenant.ownerId} = ${actor.id})`,
    })
    .from(transaction)
    .innerJoin(property, and(eq(property.id, transaction.propertyId), eq(property.ownerId, actor.id)))
    .innerJoin(category, eq(category.id, transaction.categoryId))
    .leftJoin(
      serviceContract,
      and(eq(serviceContract.id, transaction.serviceContractId), eq(serviceContract.ownerId, actor.id)),
    )
    .leftJoin(lease, and(eq(lease.id, transaction.leaseId), eq(lease.ownerId, actor.id)))
    .where(and(...filterConditions(actor.id, filters)))
    .orderBy(desc(transaction.date), desc(transaction.createdAt));
  return rows.map((row) => ({
    date: row.transaction.date,
    propertyAlias: row.propertyAlias,
    kind: row.transaction.kind,
    categoryName: row.categoryName,
    amountCents: row.transaction.amountCents,
    contractLabel: row.provider
      ? `${SERVICE_TYPE_LABELS[row.serviceType as keyof typeof SERVICE_TYPE_LABELS] ?? row.serviceType} - ${row.provider}`
      : row.tenantName
        ? `Alquiler - ${row.tenantName}`
        : null,
    receiptUrl: row.transaction.receiptUrl,
    notes: row.transaction.notes,
  }));
}
