"use server";

import { and, eq, isNull } from "drizzle-orm";
import { requireUser } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { user } from "@/server/db/schema";

/**
 * R-USR-66: terminar o saltar el tutorial rellena `tourSeenAt` en la cuenta de la sesion (el `id`
 * nunca llega del cliente). Si ya tenia valor no cambia.
 */
export async function markTourSeenAction(): Promise<void> {
  const actor = await requireUser();
  await getDb()
    .update(user)
    .set({ tourSeenAt: new Date() })
    .where(and(eq(user.id, actor.id), isNull(user.tourSeenAt)));
}
