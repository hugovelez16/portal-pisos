import { verifyJWT } from "better-auth/crypto";
import { eq } from "drizzle-orm";
import { classifyVerificationLink, normalizeEmail } from "@/domain/email-verification";
import { getConfig } from "@/server/config";
import { getDb } from "@/server/db/client";
import { user } from "@/server/db/schema";
import { getAuth } from "./index";
import { getLinkRegistry } from "./verification-state";

export type VerifyLinkResult =
  | { status: "verificado" }
  | { status: "caducado" | "usado" | "sustituido" | "no-valido"; email?: string };

function errorCode(error: unknown): string | undefined {
  const body = (error as { body?: { code?: unknown } } | null)?.body;
  return typeof body?.code === "string" ? body.code : undefined;
}

/**
 * R-USR-48, R-USR-52, R-USR-53: decide si el enlace verifica la cuenta o por que no.
 * Primero se comprueba la firma y la caducidad, para no revelar el estado de una cuenta con un token inventado.
 */
export async function resolveVerificationLink(token: string): Promise<VerifyLinkResult> {
  const payload = await verifyJWT<{ email?: unknown }>(token, getConfig().BETTER_AUTH_SECRET);
  if (!payload || typeof payload.email !== "string") {
    try {
      await getAuth().api.verifyEmail({ query: { token } });
    } catch (error) {
      if (errorCode(error) === "TOKEN_EXPIRED") return { status: "caducado" };
    }
    return { status: "no-valido" };
  }

  const email = normalizeEmail(payload.email);
  const [account] = await getDb()
    .select({ emailVerified: user.emailVerified })
    .from(user)
    .where(eq(user.email, email));
  const state = classifyVerificationLink({
    accountExists: Boolean(account),
    accountVerified: account?.emailVerified ?? false,
    isCurrent: getLinkRegistry().isCurrent(email, token),
  });
  if (state !== "valido") return { status: state, email };

  try {
    await getAuth().api.verifyEmail({ query: { token } });
  } catch (error) {
    return { status: errorCode(error) === "TOKEN_EXPIRED" ? "caducado" : "no-valido", email };
  }
  return { status: "verificado" };
}
