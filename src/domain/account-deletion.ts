/**
 * Eliminacion de la cuenta con plazo de gracia (R-USR-40 a R-USR-42, docs/dominio/usuario.md).
 * Funciones puras: sin I/O.
 */

/** R-USR-41: dias de gracia entre confirmar y borrar. */
export const DELETION_GRACE_DAYS = 30;

/** R-USR-42: la tarea de purga se repite cada hora. */
export const PURGE_INTERVAL_MS = 60 * 60 * 1000;

const DAY_MS = 24 * 60 * 60 * 1000;

/** R-USR-40: el email escrito coincide con el de la cuenta sin distinguir mayusculas. */
export function deletionEmailMatches(typed: string, accountEmail: string): boolean {
  const normalized = typed.trim().toLowerCase();
  return normalized !== "" && normalized === accountEmail.trim().toLowerCase();
}

/** R-USR-41: `deletionScheduledAt` = momento de confirmar + 30 dias. */
export function deletionDateFrom(now: Date): Date {
  return new Date(now.getTime() + DELETION_GRACE_DAYS * DAY_MS);
}

/** R-USR-42: vence en cuanto llega `deletionScheduledAt` (el mismo instante incluido). */
export function isDeletionDue(scheduledAt: Date | null, now: Date): boolean {
  return scheduledAt !== null && scheduledAt.getTime() <= now.getTime();
}

/** R-USR-41: iniciar sesion antes de la fecha cancela; llegada la fecha ya no (R-USR-42). */
export function cancelsDeletionOnLogin(scheduledAt: Date | null, now: Date): boolean {
  return scheduledAt !== null && !isDeletionDue(scheduledAt, now);
}

/** Fecha del borrado para la UI, en español y en hora de Madrid ("12 de diciembre de 2026"). */
export function formatDeletionDate(date: Date): string {
  return date.toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Madrid" });
}
