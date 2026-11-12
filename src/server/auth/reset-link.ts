import { eq } from "drizzle-orm";
import { classifyResetLink, type ResetLinkState } from "@/domain/password-reset";
import { getDb } from "@/server/db/client";
import { verification } from "@/server/db/schema";

/**
 * R-USR-56, R-USR-57: estado de un enlace de recuperacion, sin consumirlo.
 * Better Auth guarda el token como `reset-password:<token>` y lo borra al usarlo.
 */
export async function resolveResetLink(token: string): Promise<ResetLinkState> {
  if (!token) return "usado-o-no-valido";
  const [row] = await getDb()
    .select({ expiresAt: verification.expiresAt })
    .from(verification)
    .where(eq(verification.identifier, `reset-password:${token}`));
  return classifyResetLink({ expiresAt: row?.expiresAt ?? null, now: new Date() });
}
