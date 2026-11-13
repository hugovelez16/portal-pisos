import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { isLeaseActive } from "@/domain/lease";
import { collectPending, type Pending } from "@/domain/recurring";
import { RENT_CATEGORY_CODE } from "@/domain/rent-collection";
import { centsToInput } from "@/domain/transaction";
import { findLease } from "@/features/leases/queries";
import { findServiceContract } from "@/features/service-contracts/queries";
import { todayInSpain } from "@/features/transactions/options";
import { requireUser } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { category } from "@/server/db/schema";
import { selectTemplate, selectTemplates, toPendingSource, type TemplateRow } from "./state";

export type { TemplateRow } from "./state";

/** Valores del formulario de plantilla (todo texto, como en el `FormData`). */
export type TemplateFormValues = {
  propertyId: string;
  kind: "income" | "expense";
  categoryId: string;
  amount: string;
  periodicity: string;
  dayOfMonth: string;
  startDate: string;
  endDate: string;
  serviceContractId: string;
  leaseId: string;
  notes: string;
};

/** R-REC-02: plantillas del usuario de la sesion. */
export async function listTemplates(): Promise<TemplateRow[]> {
  const actor = await requireUser();
  return selectTemplates(getDb(), actor.id);
}

/** R-REC-04: la plantilla de otro usuario o inexistente es `null`. */
export async function findTemplate(id: string): Promise<TemplateRow | null> {
  const actor = await requireUser();
  if (!z.uuid().safeParse(id).success) return null;
  return selectTemplate(getDb(), actor.id, id);
}

/** R-REC-17, R-REC-18: pendientes del usuario de la sesion, por fecha. */
export async function listPending(): Promise<Pending[]> {
  const rows = await listTemplates();
  return collectPending(rows.map(toPendingSource), todayInSpain());
}

export function templateToFormValues(row: TemplateRow): TemplateFormValues {
  return {
    propertyId: row.propertyId,
    kind: row.kind as "income" | "expense",
    categoryId: row.categoryId,
    amount: row.amountCents === null ? "" : centsToInput(row.amountCents),
    periodicity: row.periodicity,
    dayOfMonth: String(row.dayOfMonth),
    startDate: row.startDate,
    endDate: row.endDate ?? "",
    serviceContractId: row.serviceContractId ?? "",
    leaseId: row.leaseId ?? "",
    notes: row.notes ?? "",
  };
}

/** Plantilla vacia: primera fecha hoy y su dia del mes. */
export function emptyTemplateValues(today: string): TemplateFormValues {
  return {
    propertyId: "",
    kind: "expense",
    categoryId: "",
    amount: "",
    periodicity: "monthly",
    dayOfMonth: String(Number(today.slice(8, 10))),
    startDate: today,
    endDate: "",
    serviceContractId: "",
    leaseId: "",
    notes: "",
  };
}

/**
 * R-REC-27: "Hacer recurrente" desde un contrato de servicio con importe y periodicidad: gasto,
 * importe, periodicidad, enlace al contrato y la categoria base con el codigo de su `serviceType`.
 * `null` si el contrato no es del usuario o le falta importe o periodicidad.
 */
export async function prefillFromServiceContract(id: string, today: string): Promise<TemplateFormValues | null> {
  const contract = await findServiceContract(id);
  if (!contract || contract.referenceAmountCents === null || contract.periodicity === null) return null;
  const [base] = await getDb()
    .select({ id: category.id })
    .from(category)
    .where(and(eq(category.code, contract.serviceType), isNull(category.ownerId)))
    .limit(1);
  return {
    ...emptyTemplateValues(today),
    propertyId: contract.propertyId,
    kind: "expense",
    categoryId: base?.id ?? "",
    amount: centsToInput(contract.referenceAmountCents),
    periodicity: contract.periodicity,
    serviceContractId: contract.id,
  };
}

/** R-REC-28, R-REC-12: "Hacer recurrente" desde un contrato de alquiler vigente. */
export async function prefillFromLease(id: string, today: string): Promise<TemplateFormValues | null> {
  const found = await findLease(id);
  if (!found || !isLeaseActive(found, today)) return null;
  // R-MOV-38: el cobro lleva la categoria base `rent`.
  const [rent] = await getDb()
    .select({ id: category.id })
    .from(category)
    .where(and(eq(category.code, RENT_CATEGORY_CODE), isNull(category.ownerId)))
    .limit(1);
  return {
    ...emptyTemplateValues(today),
    propertyId: found.propertyId,
    kind: "income",
    categoryId: rent?.id ?? "",
    periodicity: "monthly",
    leaseId: found.id,
  };
}
