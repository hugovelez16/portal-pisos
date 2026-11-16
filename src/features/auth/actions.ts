"use server";

import { getAuth } from "@/server/auth";
import { getClientIp } from "@/server/auth/client-ip";
import { getIpMailLimiter, getIpTokenLimiter, getResendLimiter, getResetLimiter } from "@/server/auth/verification-state";
import { requestPasswordResetSchema, resendVerificationSchema, resetPasswordSchema } from "./schema";

/**
 * R-USR-68: limite por IP. Sin IP (sin gateway delante, p. ej. e2e) no se limita.
 * Devuelve true si la IP supero el limite.
 */
async function ipExceeded(limiter: ReturnType<typeof getIpMailLimiter>): Promise<boolean> {
  const ip = await getClientIp();
  return ip !== null && !limiter.attempt(ip, Date.now()).allowed;
}

export type ResendState = { status: "sent" } | { status: "limit" } | { status: "invalid"; message: string };

/**
 * R-USR-49: reenvio del email de verificacion.
 * R-USR-50: limite por email, exista o no la cuenta; superado, no se envia nada.
 * R-USR-51: respuesta neutra. Better Auth solo envia si la cuenta existe y no esta verificada.
 * R-USR-68: limite por IP, antes que el de email.
 * R-USR-52: el enlace nuevo se registra en `sendVerificationEmail` (server/auth/index.ts).
 */
export async function resendVerificationAction(input: unknown): Promise<ResendState> {
  const parsed = resendVerificationSchema.safeParse(input);
  if (!parsed.success) {
    return { status: "invalid", message: parsed.error.issues[0]?.message ?? "Datos no válidos" };
  }
  const { email } = parsed.data;
  if (await ipExceeded(getIpMailLimiter())) return { status: "limit" };
  if (!getResendLimiter().attempt(email, Date.now()).allowed) return { status: "limit" };
  try {
    await getAuth().api.sendVerificationEmail({ body: { email } });
  } catch {
    // R-USR-51: un fallo del envio no distingue cuentas.
    console.warn("[WARNING] no se pudo reenviar el email de verificacion");
  }
  return { status: "sent" };
}

export type RequestResetState = ResendState;
export type ResetPasswordState = { status: "done" } | { status: "link" } | { status: "limit" } | { status: "invalid"; message: string };

/**
 * R-USR-54: peticion de recuperacion con respuesta neutra. Better Auth solo envia si la cuenta existe.
 * R-USR-55: limite por email, exista o no la cuenta; superado, no se envia nada.
 * R-USR-68: limite por IP, antes que el de email.
 */
export async function requestPasswordResetAction(input: unknown): Promise<RequestResetState> {
  const parsed = requestPasswordResetSchema.safeParse(input);
  if (!parsed.success) {
    return { status: "invalid", message: parsed.error.issues[0]?.message ?? "Datos no válidos" };
  }
  const { email } = parsed.data;
  if (await ipExceeded(getIpMailLimiter())) return { status: "limit" };
  if (!getResetLimiter().attempt(email, Date.now()).allowed) return { status: "limit" };
  try {
    await getAuth().api.requestPasswordReset({ body: { email } });
  } catch {
    // R-USR-54: un fallo del envio no distingue cuentas.
    console.warn("[WARNING] no se pudo enviar el email de recuperacion");
  }
  return { status: "sent" };
}

/**
 * R-USR-38, R-USR-58: fija la contraseña nueva con el token del enlace.
 * Better Auth consume el token y cierra todas las sesiones (`revokeSessionsOnPasswordReset`).
 * R-USR-57: un token caducado, usado o no valido no cambia nada.
 * R-USR-59: sin cuenta de credenciales (solo Google), Better Auth la crea.
 * R-USR-68: limite por IP; superado, no se llama a Better Auth.
 */
export async function resetPasswordAction(input: unknown): Promise<ResetPasswordState> {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { status: "invalid", message: parsed.error.issues[0]?.message ?? "Datos no válidos" };
  }
  if (await ipExceeded(getIpTokenLimiter())) return { status: "limit" };
  try {
    await getAuth().api.resetPassword({ body: { newPassword: parsed.data.password, token: parsed.data.token } });
  } catch {
    return { status: "link" };
  }
  return { status: "done" };
}
