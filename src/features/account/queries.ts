import { eq } from "drizzle-orm";
import { EXPIRY_NOTICE_DEFAULT_DAYS } from "@/domain/expiry-notice";
import { requireUser } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { user } from "@/server/db/schema";

/** R-USR-46: la antelacion de la sesion; el `id` sale de la sesion, nunca del cliente. */
export async function getExpiryNoticeDays(): Promise<number> {
  const actor = await requireUser();
  const [row] = await getDb().select({ days: user.expiryNoticeDays }).from(user).where(eq(user.id, actor.id)).limit(1);
  return row?.days ?? EXPIRY_NOTICE_DEFAULT_DAYS;
}
