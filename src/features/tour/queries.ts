import { eq } from "drizzle-orm";
import { shouldAutoStartTour } from "@/domain/tour";
import { requireUser } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { user } from "@/server/db/schema";

/** R-USR-65: si el tutorial debe abrirse solo; el `id` sale de la sesion, nunca del cliente. */
export async function getAutoStartTour(): Promise<boolean> {
  const actor = await requireUser();
  const [row] = await getDb().select({ seenAt: user.tourSeenAt }).from(user).where(eq(user.id, actor.id)).limit(1);
  // Sin fila (cuenta ya borrada) no se abre nada.
  return row ? shouldAutoStartTour(row.seenAt) : false;
}
