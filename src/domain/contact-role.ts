/**
 * Reglas de Rol de contacto (docs/dominio/contacto.md). Funciones puras: sin I/O.
 */

export type BaseContactRole = { code: string; name: string };

/** R-CON-25: lista base, comun a todos los usuarios. Los nombres son los de la UI. */
export const BASE_CONTACT_ROLES: readonly BaseContactRole[] = [
  { code: "plumber", name: "Fontanero" },
  { code: "electrician", name: "Electricista" },
  { code: "propertyManager", name: "Administrador de fincas" },
  { code: "agency", name: "Gestoría" },
  { code: "insurance", name: "Seguro" },
  { code: "other", name: "Otros" },
];

/** R-CON-25: un rol base no tiene dueño; nadie lo crea, modifica ni borra. */
export function isBaseRole(role: { ownerId: string | null }): boolean {
  return role.ownerId === null;
}

/** R-CON-26: sin espacios al principio ni al final. */
export function normalizeRoleName(value: string): string {
  return value.trim();
}

function key(name: string): string {
  return normalizeRoleName(name).toLocaleLowerCase("es");
}

/**
 * R-CON-26: obligatorio, unico entre los propios del usuario sin distinguir mayusculas y distinto
 * del nombre de todo rol base. `otherNames` son los nombres de los demas roles propios del usuario
 * (sin el que se renombra).
 */
export function validateOwnRoleName(
  name: string,
  otherNames: readonly string[],
): { ok: true } | { ok: false; reason: "empty" | "duplicate" | "base-name" } {
  if (normalizeRoleName(name) === "") return { ok: false, reason: "empty" };
  const wanted = key(name);
  if (BASE_CONTACT_ROLES.some((base) => key(base.name) === wanted)) return { ok: false, reason: "base-name" };
  if (otherNames.some((other) => key(other) === wanted)) return { ok: false, reason: "duplicate" };
  return { ok: true };
}

/** R-CON-27: sin contactos se borra; con contactos se archiva. */
export function decideRoleRemoval(contactCount: number): "delete" | "archive" {
  return contactCount === 0 ? "delete" : "archive";
}

/**
 * R-CON-24: un rol base o propio del usuario de la sesion; el de otro usuario no. R-CON-27: uno
 * archivado no se ofrece para asignar, salvo al contacto que ya lo tiene (`alreadyAssigned`).
 */
export function canAssignRole(
  role: { ownerId: string | null; archivedAt: Date | null },
  actorId: string,
  options: { alreadyAssigned?: boolean } = {},
): boolean {
  if (role.ownerId !== null && role.ownerId !== actorId) return false;
  return role.archivedAt === null || options.alreadyAssigned === true;
}
