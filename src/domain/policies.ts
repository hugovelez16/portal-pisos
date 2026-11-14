import type { Role } from "./roles";

export type Actor = { id: string; role: Role };

/**
 * R-USR-13, R-USR-14, R-USR-15: el contenido de un usuario solo lo ve su dueño.
 * El rol `admin` no da acceso al contenido de otros (ADR-0002).
 */
export function canAccessOwned(actor: Actor, ownerId: string): boolean {
  return actor.id === ownerId;
}

/** R-USR-16: solo `admin` accede a `/admin`. */
export function canAccessAdminPanel(actor: Actor): boolean {
  return actor.role === "admin";
}

/**
 * R-CON-12: un vinculo une un contacto y un inmueble del mismo usuario. Si alguno es de otro,
 * se rechaza como si no existiera (R-CON-04, R-CON-05, R-INM-05).
 */
export function canLinkContact(actor: Actor, contactOwnerId: string, propertyOwnerId: string): boolean {
  return canAccessOwned(actor, contactOwnerId) && canAccessOwned(actor, propertyOwnerId);
}

/**
 * R-USR-29, R-USR-30, R-USR-31: cada usuario exporta solo su propia cuenta. El rol `admin`
 * no exporta la de nadie mas.
 */
export function canExportAccount(actor: Actor, accountId: string): boolean {
  return canAccessOwned(actor, accountId);
}

/**
 * R-COM-07, R-COM-08: solo el admin lista los comentarios y los marca como revisados. El autor
 * tampoco ve ni edita los suyos.
 */
export function canManageFeedback(actor: Actor): boolean {
  return actor.role === "admin";
}

/**
 * R-USR-16: solo `admin` ve el changelog técnico en `/novedades`; el resto ve las notas
 * para usuarios.
 */
export function canViewTechnicalChangelog(actor: Actor): boolean {
  return actor.role === "admin";
}

/** R-MOD-23: solo el admin edita el catalogo de modulos y gestiona las invitaciones a betas. */
export function canManageModules(actor: Actor): boolean {
  return actor.role === "admin";
}
