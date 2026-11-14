import { eq } from "drizzle-orm";
import { listProperties } from "@/features/properties/queries";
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

/** R-USR-67: id del primer inmueble activo del usuario de la sesion (R-INM-04), para que el tutorial visite su ficha. */
export async function getFirstActivePropertyId(): Promise<string | null> {
  const [first] = await listProperties("active");
  return first?.id ?? null;
}
