import { and, asc, eq, sql, type SQL } from "drizzle-orm";
import { validateClaim, type PendingSource, type TemplateState } from "@/domain/recurring";
import type { Periodicity } from "@/domain/service-contract";
import type { Database } from "@/server/db/client";
import { category, lease, leaseTenant, property, recurringTemplate, serviceContract, tenant } from "@/server/db/schema";
import { SERVICE_TYPE_LABELS } from "@/lib/labels";

/**
 * Lectura de plantillas con lo que hace falta para decidir pendientes (R-REC-17). Recibe la base o
 * una transaccion y el `owner_id` de la sesion; nunca un dueño del cliente (R-REC-02). Los joins
 * tambien filtran por el dueño (R-REC-03).
 */
type Reader = Pick<Database, "select" | "update">;

export type TemplateRecord = typeof recurringTemplate.$inferSelect;

export type TemplateRow = TemplateRecord & {
  propertyAlias: string;
  propertyArchived: boolean;
  categoryName: string;
  categoryArchived: boolean;
  serviceLabel: string | null;
  serviceEndDate: string | null;
  tenantName: string | null;
  lease: { startDate: string; endDate: string; terminationDate: string | null; baseRentCents: number } | null;
};

function query(db: Reader, ownerId: string, extra: SQL[] = []) {
  return db
    .select({
      template: recurringTemplate,
      propertyAlias: property.alias,
      propertyArchivedAt: property.archivedAt,
      categoryName: category.name,
      categoryArchivedAt: category.archivedAt,
      serviceType: serviceContract.serviceType,
      provider: serviceContract.provider,
      serviceEndDate: serviceContract.endDate,
      leaseStartDate: lease.startDate,
      leaseEndDate: lease.endDate,
      leaseTerminationDate: lease.terminationDate,
      leaseBaseRentCents: lease.baseRentCents,
      // R-ALQ-17: todos los inquilinos del contrato, por `owner_id`.
      tenantName: sql<string | null>`(select string_agg(${tenant.name}, ', ' order by ${tenant.name}) from ${leaseTenant} inner join ${tenant} on ${tenant.id} = ${leaseTenant.tenantId} where ${leaseTenant.leaseId} = ${lease.id} and ${leaseTenant.ownerId} = ${ownerId} and ${tenant.ownerId} = ${ownerId})`,
    })
    .from(recurringTemplate)
    .innerJoin(property, and(eq(property.id, recurringTemplate.propertyId), eq(property.ownerId, ownerId)))
    .innerJoin(category, eq(category.id, recurringTemplate.categoryId))
    .leftJoin(
      serviceContract,
      and(eq(serviceContract.id, recurringTemplate.serviceContractId), eq(serviceContract.ownerId, ownerId)),
    )
    .leftJoin(lease, and(eq(lease.id, recurringTemplate.leaseId), eq(lease.ownerId, ownerId)))
    .where(and(eq(recurringTemplate.ownerId, ownerId), ...extra));
}

type RawRow = Awaited<ReturnType<typeof query>>[number];

function toRow(raw: RawRow): TemplateRow {
  const type = raw.serviceType ? (SERVICE_TYPE_LABELS[raw.serviceType as keyof typeof SERVICE_TYPE_LABELS] ?? raw.serviceType) : null;
  return {
    ...raw.template,
    propertyAlias: raw.propertyAlias,
    propertyArchived: raw.propertyArchivedAt !== null,
    categoryName: raw.categoryName,
    categoryArchived: raw.categoryArchivedAt !== null,
    serviceLabel: type && raw.provider ? `${type} - ${raw.provider}` : null,
    serviceEndDate: raw.serviceEndDate,
    tenantName: raw.tenantName,
    lease:
      raw.leaseStartDate && raw.leaseEndDate && raw.leaseBaseRentCents !== null
        ? {
            startDate: raw.leaseStartDate,
            endDate: raw.leaseEndDate,
            terminationDate: raw.leaseTerminationDate,
            baseRentCents: raw.leaseBaseRentCents,
          }
        : null,
  };
}

/** Plantillas del usuario, por inmueble y fecha. */
export async function selectTemplates(db: Reader, ownerId: string): Promise<TemplateRow[]> {
  const rows = await query(db, ownerId).orderBy(asc(property.alias), asc(recurringTemplate.nextDate), asc(recurringTemplate.id));
  return rows.map(toRow);
}

/** R-REC-04: la plantilla de otro usuario o inexistente es `null`. */
export async function selectTemplate(db: Reader, ownerId: string, id: string): Promise<TemplateRow | null> {
  const [row] = await query(db, ownerId, [eq(recurringTemplate.id, id)]).limit(1);
  return row ? toRow(row) : null;
}

/** R-REC-17: estado de la plantilla para decidir sus pendientes. */
export function toTemplateState(row: TemplateRow): TemplateState {
  return {
    startDate: row.startDate,
    dayOfMonth: row.dayOfMonth,
    periodicity: row.periodicity as Periodicity,
    nextDate: row.nextDate,
    endDate: row.endDate,
    paused: row.paused,
    propertyArchived: row.propertyArchived,
    serviceContractEndDate: row.serviceContractId ? row.serviceEndDate : null,
    lease: row.leaseId ? (row.lease ?? { startDate: "9999-12-31", endDate: "9999-12-31", terminationDate: null }) : null,
  };
}

/** Nombre de la plantilla en listas y pendientes: categoria y contrato enlazado. */
export function templateLabel(row: TemplateRow): string {
  const contract = row.serviceLabel ?? row.tenantName;
  return contract ? `${row.categoryName} · ${contract}` : row.categoryName;
}

/** R-REC-12, R-REC-24: el importe de una plantilla de alquiler es el `baseRent` vigente del contrato. */
export function templateAmountCents(row: TemplateRow): number {
  return row.amountCents ?? row.lease?.baseRentCents ?? 0;
}

export function toPendingSource(row: TemplateRow): PendingSource {
  return {
    ...toTemplateState(row),
    id: row.id,
    label: templateLabel(row),
    propertyId: row.propertyId,
    propertyAlias: row.propertyAlias,
    kind: row.kind as "income" | "expense",
    amountCents: templateAmountCents(row),
    leaseId: row.leaseId,
  };
}

export const STALE_OCCURRENCE_MESSAGE = "Esa ocurrencia ya no está pendiente: puede que ya se haya confirmado u omitido";

/**
 * R-REC-18, R-REC-22, R-REC-23: reclama la pendiente mas antigua de la plantilla y avanza `nextDate`.
 * Va dentro de la transaccion que crea el movimiento: si el `nextDate` cambio entretanto (otra
 * pestaña), no actualiza ninguna fila y quien llama deshace. Devuelve la plantilla o un mensaje.
 */
export async function claimOccurrence(
  db: Reader,
  ownerId: string,
  occurrence: { templateId: string; date: string },
  today: string,
): Promise<{ ok: true; template: TemplateRow } | { ok: false; message: string }> {
  if (occurrence.templateId === "") return { ok: false, message: STALE_OCCURRENCE_MESSAGE };
  const row = await selectTemplate(db, ownerId, occurrence.templateId);
  if (!row) return { ok: false, message: "La plantilla no existe" };
  const claim = validateClaim(toTemplateState(row), occurrence.date, today);
  if (!claim.ok) return { ok: false, message: STALE_OCCURRENCE_MESSAGE };
  const updated = await db
    .update(recurringTemplate)
    .set({ nextDate: claim.nextDate, updatedAt: new Date() })
    .where(
      and(
        eq(recurringTemplate.id, row.id),
        eq(recurringTemplate.ownerId, ownerId),
        eq(recurringTemplate.nextDate, row.nextDate),
      ),
    )
    .returning({ id: recurringTemplate.id });
  if (updated.length === 0) return { ok: false, message: STALE_OCCURRENCE_MESSAGE };
  return { ok: true, template: row };
}
