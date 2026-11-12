/**
 * Reglas de Contrato de servicio (docs/dominio/contrato-servicio.md). Funciones puras: sin I/O.
 * Las fechas son `AAAA-MM-DD`: se comparan como texto.
 */
import type { Decision } from "./property";
import { canEditProperty } from "./property";

export { SERVICE_TYPES, type ServiceType } from "./lease";

/** R-SRV-08 */
export const HOLDERS = ["owner", "tenant", "other"] as const;
export type Holder = (typeof HOLDERS)[number];

/** R-SRV-12 */
export const PERIODICITIES = ["monthly", "bimonthly", "quarterly", "semiannual", "annual"] as const;
export type Periodicity = (typeof PERIODICITIES)[number];

export type HolderProblem = "tenant-required" | "tenant-not-allowed" | "holder-name-required" | "holder-name-not-allowed";

/** R-SRV-25, R-SRV-26: `tenantId` solo con `tenant`; `holderName` solo con `other`. */
export function validateHolder(value: {
  holder: Holder;
  tenantId: string | null;
  holderName: string | null;
}): HolderProblem | null {
  if (value.holder === "tenant" && value.tenantId === null) return "tenant-required";
  if (value.holder !== "tenant" && value.tenantId !== null) return "tenant-not-allowed";
  if (value.holder === "other" && value.holderName === null) return "holder-name-required";
  if (value.holder !== "other" && value.holderName !== null) return "holder-name-not-allowed";
  return null;
}

/** R-SRV-15: si hay las dos fechas, la baja es igual o posterior al alta. */
export function validateServiceContractDates(value: {
  startDate: string | null;
  endDate: string | null;
}): "end-before-start" | null {
  if (value.startDate !== null && value.endDate !== null && value.endDate < value.startDate) return "end-before-start";
  return null;
}

/** R-SRV-16: vigente sin `endDate` o con `endDate` hoy o posterior. */
export function isServiceContractActive(contract: { endDate: string | null }, today: string): boolean {
  return contract.endDate === null || contract.endDate >= today;
}

/** R-SRV-20: no se crea un contrato en un inmueble archivado. */
export function canCreateServiceContract(property: { archivedAt: Date | null }): boolean {
  return canEditProperty(property);
}

/** R-SRV-31: los contratos de un inmueble archivado son de solo lectura. */
export function canModifyServiceContract(property: { archivedAt: Date | null }): boolean {
  return canEditProperty(property);
}

/** R-SRV-32, R-SRV-33: se borra solo sin movimientos enlazados. */
export function canDeleteServiceContract(usage: { linkedTransactions: number }): Decision<"has-transactions"> {
  return usage.linkedTransactions === 0 ? { ok: true } : { ok: false, reason: "has-transactions" };
}

/**
 * R-MOV-09, R-MOV-10: un movimiento enlaza como mucho un contrato, y es de su mismo inmueble.
 * R-MOV-11: no se mira si el contrato esta dado de baja.
 */
export function validateContractLink(value: {
  propertyId: string;
  leaseId: string | null;
  serviceContractId: string | null;
  contractPropertyId: string | null;
}): "both-contracts" | "other-property" | null {
  if (value.serviceContractId !== null && value.leaseId !== null) return "both-contracts";
  if (value.serviceContractId !== null && value.contractPropertyId !== value.propertyId) return "other-property";
  return null;
}
