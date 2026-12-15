/**
 * Reglas de Contrato de alquiler (docs/dominio/alquiler.md). Funciones puras: sin I/O.
 * Las fechas son `AAAA-MM-DD`: se comparan como texto.
 */
import { canEditProperty } from "./property";
import { parseAmountToCents } from "./transaction";

/** R-ALQ-19: tipos de servicio (glosario `ServiceType`). */
export const SERVICE_TYPES = ["water", "electricity", "gas", "tv", "internet", "insurance", "community", "propertyTax", "other"] as const;
export type ServiceType = (typeof SERVICE_TYPES)[number];

type Dates = { startDate: string; endDate: string; terminationDate: string | null };

/** R-ALQ-11, R-ALQ-31 */
export function validateLeaseDates(lease: Dates): "end-not-after-start" | "termination-out-of-range" | null {
  if (lease.endDate <= lease.startDate) return "end-not-after-start";
  const { terminationDate } = lease;
  if (terminationDate !== null && (terminationDate < lease.startDate || terminationDate > lease.endDate)) {
    return "termination-out-of-range";
  }
  return null;
}

/** R-ALQ-31: la rescision, si existe; si no, el fin pactado. */
export function effectiveEndDate(lease: Pick<Dates, "endDate" | "terminationDate">): string {
  return lease.terminationDate ?? lease.endDate;
}

/** R-ALQ-13, R-ALQ-14: vigente si hoy esta entre el inicio y el fin efectivo, ambos incluidos. */
export function isLeaseActive(lease: Dates, today: string): boolean {
  return lease.startDate <= today && today <= effectiveEndDate(lease);
}

/** R-INM-24: vigente o con inicio posterior a hoy. */
export function isCurrentOrFuture(lease: Dates, today: string): boolean {
  return effectiveEndDate(lease) >= today;
}

/** R-ALQ-34: importe mayor que 0 con 2 decimales como maximo, en centimos. */
export function parseDepositToCents(value: string): number | null {
  return parseAmountToCents(value);
}

/** R-ALQ-19: sin repetidos. */
export function hasDuplicates(values: readonly string[]): boolean {
  return new Set(values).size !== values.length;
}

/** R-ALQ-15: no se crea un contrato en un inmueble archivado. */
export function canCreateLease(property: { archivedAt: Date | null }): boolean {
  return canEditProperty(property);
}

/** R-ALQ-16: los contratos de un inmueble archivado son de solo lectura. */
export function canModifyLease(property: { archivedAt: Date | null }): boolean {
  return canEditProperty(property);
}
