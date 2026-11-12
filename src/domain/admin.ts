import type { Actor } from "./policies";
import type { Role } from "./roles";

/** R-USR-18: un usuario es activo si tuvo actividad de sesion en los ultimos 30 dias. */
export const ACTIVE_WINDOW_DAYS = 30;

export function activeSince(now: Date): Date {
  return new Date(now.getTime() - ACTIVE_WINDOW_DAYS * 24 * 60 * 60 * 1000);
}

export type Decision = { ok: true } | { ok: false; message: string };

/**
 * R-USR-19, R-USR-36: el admin solo modera cuentas `user` ajenas. No bloquea ni elimina
 * a otro admin ni a si mismo.
 */
export function canModerateAccount(actor: Actor, target: { id: string; role: Role }): Decision {
  if (actor.role !== "admin") return { ok: false, message: "Acceso denegado" };
  if (target.id === actor.id || target.role === "admin") {
    return { ok: false, message: "No se puede bloquear ni eliminar a un administrador" };
  }
  return { ok: true };
}

/** R-USR-39: el motivo es obligatorio. El bloqueo es indefinido, sin `banExpires`. */
export function parseBanReason(
  raw: FormDataEntryValue | null,
): { ok: true; reason: string } | { ok: false; message: string } {
  const reason = typeof raw === "string" ? raw.trim() : "";
  if (reason.length === 0) return { ok: false, message: "El motivo del bloqueo es obligatorio" };
  return { ok: true, reason };
}
