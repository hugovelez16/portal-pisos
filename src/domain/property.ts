/**
 * Reglas de Inmueble (docs/dominio/inmueble.md). Funciones puras: sin I/O.
 */

export const CADASTRAL_REFERENCE_LENGTH = 20;

export type Decision<Reason extends string> = { ok: true } | { ok: false; reason: Reason };

/** R-INM-16: el rechazo de un borrado dice que hay datos asociados y que se puede archivar. */
export const DELETE_BLOCKED_MESSAGE =
  "Este inmueble tiene datos asociados (contratos, alquileres o movimientos) y no se puede borrar. Puedes archivarlo.";

/** R-INM-07: sin espacios en blanco al principio ni al final. */
export function normalizeText(value: string): string {
  return value.trim();
}

/** R-INM-07, R-INM-08: un opcional vacio o de solo espacios se guarda sin valor. */
export function normalizeOptionalText(value: string | null | undefined): string | null {
  const text = normalizeText(value ?? "");
  return text === "" ? null : text;
}

/** R-INM-19: se guarda en mayusculas y sin espacios; vacio queda sin valor (R-INM-08). */
export function normalizeCadastralReference(value: string | null | undefined): string | null {
  const reference = (value ?? "").replace(/\s+/g, "").toUpperCase();
  return reference === "" ? null : reference;
}

/** R-INM-17: exactamente 5 digitos. */
export function isValidPostalCode(value: string): boolean {
  return /^[0-9]{5}$/.test(value);
}

/** R-INM-19: 20 caracteres alfanumericos (A-Z y 0-9), sobre el valor ya normalizado. */
export function isValidCadastralReference(value: string): boolean {
  return new RegExp(`^[A-Z0-9]{${CADASTRAL_REFERENCE_LENGTH}}$`).test(value);
}

/** R-INM-09: URL absoluta con esquema http o https. R-INM-10: no se comprueba el contenido. */
export function isValidDeedUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

type ArchivableState = { archivedAt: Date | null };

/** R-INM-11: archivado si y solo si `archivedAt` tiene valor. */
export function isArchived(property: ArchivableState): boolean {
  return property.archivedAt !== null;
}

/** R-INM-23: un inmueble archivado esta en solo lectura. */
export function canEditProperty(property: ArchivableState): boolean {
  return !isArchived(property);
}

/**
 * R-INM-12, R-INM-24: no se archiva uno ya archivado ni uno con un alquiler vigente o futuro.
 * `hasCurrentOrFutureLease` lo calcula quien llama (el alquiler vive en otra entidad).
 */
export function canArchiveProperty(
  property: ArchivableState & { hasCurrentOrFutureLease: boolean },
): Decision<"already-archived" | "active-lease"> {
  if (isArchived(property)) return { ok: false, reason: "already-archived" };
  if (property.hasCurrentOrFutureLease) return { ok: false, reason: "active-lease" };
  return { ok: true };
}

/** R-INM-22: solo se desarchiva un inmueble archivado. */
export function canUnarchiveProperty(property: ArchivableState): Decision<"not-archived"> {
  return isArchived(property) ? { ok: true } : { ok: false, reason: "not-archived" };
}

export type PropertyAssociations = { serviceContracts: number; leases: number; transactions: number };

/**
 * R-INM-14, R-INM-15: se borra solo sin contratos de servicio, alquileres ni movimientos.
 * Los contactos vinculados no cuentan (R-INM-15).
 */
export function canDeleteProperty(associations: PropertyAssociations): Decision<"has-associations"> {
  const total = associations.serviceContracts + associations.leases + associations.transactions;
  return total === 0 ? { ok: true } : { ok: false, reason: "has-associations" };
}
