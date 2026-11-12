"use server";

import { getAuth } from "@/server/auth";
import { getResendLimiter } from "@/server/auth/verification-state";
import { resendVerificationSchema } from "./schema";

export type ResendState = { status: "sent" } | { status: "limit" } | { status: "invalid"; message: string };

/**
 * R-USR-49: reenvio del email de verificacion.
 * R-USR-50: limite por email, exista o no la cuenta; superado, no se envia nada.
 * R-USR-51: respuesta neutra. Better Auth solo envia si la cuenta existe y no esta verificada.
 * R-USR-52: el enlace nuevo se registra en `sendVerificationEmail` (server/auth/index.ts).
 */
export async function resendVerificationAction(input: unknown): Promise<ResendState> {
  const parsed = resendVerificationSchema.safeParse(input);
  if (!parsed.success) {
    return { status: "invalid", message: parsed.error.issues[0]?.message ?? "Datos no válidos" };
  }
  const { email } = parsed.data;
  if (!getResendLimiter().attempt(email, Date.now()).allowed) return { status: "limit" };
  try {
    await getAuth().api.sendVerificationEmail({ body: { email } });
  } catch {
    // R-USR-51: un fallo del envio no distingue cuentas.
    console.warn("[WARNING] no se pudo reenviar el email de verificacion");
  }
  return { status: "sent" };
}
