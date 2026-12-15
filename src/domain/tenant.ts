/**
 * Reglas de Inquilino (docs/dominio/alquiler.md). Funciones puras: sin I/O.
 */
import { isLeaseActive } from "./lease";
import type { Decision } from "./property";

export { normalizeOptionalText, normalizeText } from "./property";

export const ID_TYPES = ["dni", "nie", "passport", "other"] as const;
export type IdType = (typeof ID_TYPES)[number];

const CONTROL_LETTERS = "TRWAGMYFPDXBNJZSQVHLCKE";

/** R-ALQ-25: la letra de control es el numero modulo 23 sobre `TRWAGMYFPDXBNJZSQVHLCKE`. */
function controlLetter(digits: string): string {
  return CONTROL_LETTERS[Number(digits) % 23]!;
}

/**
 * R-ALQ-25, R-ALQ-26: con `dni` o `nie` se guarda en mayusculas y sin espacios ni guiones, y se
 * comprueba la letra de control; con `passport` u `other` es texto libre recortado.
 */
export function normalizeIdDocument(
  type: IdType,
  value: string,
): { ok: true; value: string } | { ok: false } {
  if (type === "passport" || type === "other") return { ok: true, value: value.trim() };
  const id = value.replace(/[\s-]+/g, "").toUpperCase();
  if (type === "dni") {
    const match = /^([0-9]{8})([A-Z])$/.exec(id);
    return match && controlLetter(match[1]!) === match[2] ? { ok: true, value: id } : { ok: false };
  }
  const match = /^([XYZ])([0-9]{7})([A-Z])$/.exec(id);
  if (!match) return { ok: false };
  const prefix = { X: "0", Y: "1", Z: "2" }[match[1] as "X" | "Y" | "Z"];
  return controlLetter(prefix + match[2]) === match[3] ? { ok: true, value: id } : { ok: false };
}

/** R-ALQ-27 (R-CON-22): digitos, espacios y un `+` opcional al principio; entre 9 y 15 digitos. */
export function isValidPhone(value: string): boolean {
  if (!/^\+?[0-9 ]+$/.test(value)) return false;
  const digits = value.replace(/[^0-9]/g, "").length;
  return digits >= 9 && digits <= 15;
}

/** R-ALQ-27 (R-CON-10): el email se guarda en minusculas. */
export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

/** R-ALQ-27 (R-CON-09): `parte-local@dominio`, una sola `@`, sin espacios y con punto en el dominio. */
export function isValidEmail(value: string): boolean {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value);
}

type ArchivableTenant = { archivedAt: Date | null };

/** R-ALQ-28: un inquilino con contratos se archiva; solo se archiva uno activo. */
export function canArchiveTenant(tenant: ArchivableTenant): Decision<"already-archived"> {
  return tenant.archivedAt === null ? { ok: true } : { ok: false, reason: "already-archived" };
}

/** R-ALQ-29: solo se desarchiva un inquilino archivado. */
export function canUnarchiveTenant(tenant: ArchivableTenant): Decision<"not-archived"> {
  return tenant.archivedAt !== null ? { ok: true } : { ok: false, reason: "not-archived" };
}

/** R-ALQ-29: un inquilino archivado no se elige como titular de un contrato nuevo. */
export function canBeLeaseHolder(tenant: ArchivableTenant): boolean {
  return tenant.archivedAt === null;
}

/**
 * R-EST-12: agrupa por inquilino los contratos vigentes hoy (R-ALQ-13, R-ALQ-14, R-ALQ-31); el
 * inquilino sin ninguno no aparece. Conserva el orden de entrada.
 */
export function groupActiveLeasesByTenant<T extends { tenantId: string; startDate: string; endDate: string; terminationDate: string | null }>(
  rows: readonly T[],
  today: string,
): Map<string, T[]> {
  const grouped = new Map<string, T[]>();
  for (const row of rows) {
    if (!isLeaseActive(row, today)) continue;
    grouped.set(row.tenantId, [...(grouped.get(row.tenantId) ?? []), row]);
  }
  return grouped;
}
