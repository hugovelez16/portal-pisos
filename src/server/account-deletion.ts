import { and, eq, isNotNull, lte, type SQL } from "drizzle-orm";
import { cancelsDeletionOnLogin, isDeletionDue } from "@/domain/account-deletion";
import type { Database } from "@/server/db/client";
import { session, user } from "@/server/db/schema";

/**
 * Borrado de cuentas (R-USR-25 a R-USR-28, R-USR-41 a R-USR-43). La misma funcion sirve a `/admin`
 * (inmediato) y a la purga programada: se borra la fila de `user` y las claves `on delete cascade`
 * borran sus sesiones, cuentas de acceso y todos sus datos. El `email` queda libre (R-USR-27).
 */
async function deleteAccounts(db: Database, condition: SQL): Promise<number> {
  const deleted = await db.delete(user).where(condition).returning({ id: user.id });
  return deleted.length;
}

/** R-USR-43: eliminacion inmediata de una cuenta desde `/admin`. R-USR-28: solo esa cuenta. */
export function deleteAccount(db: Database, userId: string): Promise<number> {
  return deleteAccounts(db, eq(user.id, userId));
}

/** R-USR-42: cuentas cuya `deletionScheduledAt` ya llego (el mismo instante incluido, como `isDeletionDue`). */
export function dueForDeletion(now: Date): SQL {
  return and(isNotNull(user.deletionScheduledAt), lte(user.deletionScheduledAt, now))!;
}

/** R-USR-42: borra en una sola sentencia las cuentas vencidas y devuelve cuantas. */
export function purgeDueAccounts(db: Database, now: Date): Promise<number> {
  return deleteAccounts(db, dueForDeletion(now));
}

/** R-USR-41: programa el borrado y cierra todas las sesiones de la cuenta. */
export async function scheduleAccountDeletion(db: Database, userId: string, at: Date): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.update(user).set({ deletionScheduledAt: at, updatedAt: new Date() }).where(eq(user.id, userId));
    await tx.delete(session).where(eq(session.userId, userId));
  });
}

export type LoginDeletionOutcome = "cancelled" | "due" | "none";

/**
 * R-USR-41: iniciar sesion antes de la fecha cancela el borrado y deja `deletionScheduledAt` vacio.
 * R-USR-42: llegada la fecha ya no se cancela; quien llama impide el inicio de sesion.
 */
export async function resolveDeletionOnLogin(db: Database, userId: string, now: Date): Promise<LoginDeletionOutcome> {
  const [row] = await db
    .select({ deletionScheduledAt: user.deletionScheduledAt })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);
  const scheduledAt = row?.deletionScheduledAt ?? null;
  if (isDeletionDue(scheduledAt, now)) return "due";
  if (!cancelsDeletionOnLogin(scheduledAt, now)) return "none";
  await db.update(user).set({ deletionScheduledAt: null, updatedAt: new Date() }).where(eq(user.id, userId));
  return "cancelled";
}
