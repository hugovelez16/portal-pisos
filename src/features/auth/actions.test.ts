import { beforeEach, describe, expect, it, vi } from "vitest";

const sendVerificationEmail = vi.fn();
const requestPasswordReset = vi.fn();
const resetPassword = vi.fn();

vi.mock("@/server/auth", () => ({ getAuth: () => ({ api: { sendVerificationEmail, requestPasswordReset, resetPassword } }) }));
let clientIp: string | null = null;
vi.mock("@/server/auth/client-ip", () => ({ getClientIp: async () => clientIp }));
vi.mock("@/server/auth/verification-state", async () => {
  const { createResendLimiter, createLinkRegistry } = await import("@/domain/email-verification");
  const { createIpLimiter } = await import("@/domain/ip-limit");
  const limiter = createResendLimiter();
  const resetLimiter = createResendLimiter();
  const ipMailLimiter = createIpLimiter({ max: 10 });
  const ipTokenLimiter = createIpLimiter({ max: 20 });
  return {
    getResendLimiter: () => limiter,
    getResetLimiter: () => resetLimiter,
    getIpMailLimiter: () => ipMailLimiter,
    getIpTokenLimiter: () => ipTokenLimiter,
    getLinkRegistry: () => createLinkRegistry(),
  };
});

import { testPassword } from "@/test/passwords";
import { requestPasswordResetAction, resendVerificationAction, resetPasswordAction } from "./actions";

describe("resendVerificationAction", () => {
  beforeEach(() => {
    sendVerificationEmail.mockReset();
    sendVerificationEmail.mockResolvedValue({ status: true });
  });

  // R-USR-49
  it("pide a Better Auth el reenvio con el email normalizado", async () => {
    const result = await resendVerificationAction({ email: "  Ana@Mail.com " });
    expect(result).toEqual({ status: "sent" });
    expect(sendVerificationEmail).toHaveBeenCalledTimes(1);
    expect(sendVerificationEmail.mock.calls[0]![0].body.email).toBe("ana@mail.com");
  });

  // R-USR-50
  it("rechaza el segundo reenvio inmediato sin enviar nada", async () => {
    await resendVerificationAction({ email: "limite@mail.com" });
    const second = await resendVerificationAction({ email: "limite@mail.com" });
    expect(second).toEqual({ status: "limit" });
    expect(sendVerificationEmail).toHaveBeenCalledTimes(1);
  });

  // R-USR-50: el limite cuenta tambien para emails sin cuenta
  it("aplica el limite aunque la cuenta no exista", async () => {
    await resendVerificationAction({ email: "fantasma@mail.com" });
    expect(await resendVerificationAction({ email: "fantasma@mail.com" })).toEqual({ status: "limit" });
  });

  // R-USR-51
  it("responde igual exista o no la cuenta y no revela errores del envio", async () => {
    sendVerificationEmail.mockRejectedValueOnce(new Error("boom"));
    const a = await resendVerificationAction({ email: "uno@mail.com" });
    const b = await resendVerificationAction({ email: "dos@mail.com" });
    expect(a).toEqual({ status: "sent" });
    expect(b).toEqual(a);
  });

  it("valida la entrada con Zod", async () => {
    const result = await resendVerificationAction({ email: "no-es-un-email" });
    expect(result).toEqual({ status: "invalid", message: "Correo electrónico no válido" });
    expect(sendVerificationEmail).not.toHaveBeenCalled();
  });

  it("rechaza una entrada que no es un objeto con email", async () => {
    expect((await resendVerificationAction(null)).status).toBe("invalid");
  });
});

describe("requestPasswordResetAction", () => {
  beforeEach(() => {
    requestPasswordReset.mockReset();
    requestPasswordReset.mockResolvedValue({ status: true });
  });

  // R-USR-54
  it("pide a Better Auth la recuperacion con el email normalizado", async () => {
    expect(await requestPasswordResetAction({ email: "  Ana@Mail.com " })).toEqual({ status: "sent" });
    expect(requestPasswordReset.mock.calls[0]![0].body.email).toBe("ana@mail.com");
  });

  // R-USR-54
  it("responde igual aunque el envio falle y no revela errores", async () => {
    requestPasswordReset.mockRejectedValueOnce(new Error("boom"));
    const a = await requestPasswordResetAction({ email: "uno@mail.com" });
    const b = await requestPasswordResetAction({ email: "dos@mail.com" });
    expect(a).toEqual({ status: "sent" });
    expect(b).toEqual(a);
  });

  // R-USR-55
  it("rechaza la segunda peticion inmediata sin enviar nada", async () => {
    await requestPasswordResetAction({ email: "limite-reset@mail.com" });
    expect(await requestPasswordResetAction({ email: "limite-reset@mail.com" })).toEqual({ status: "limit" });
    expect(requestPasswordReset).toHaveBeenCalledTimes(1);
  });

  // R-USR-55: el limite cuenta tambien para emails sin cuenta
  it("aplica el limite aunque la cuenta no exista", async () => {
    await requestPasswordResetAction({ email: "fantasma-reset@mail.com" });
    expect(await requestPasswordResetAction({ email: "fantasma-reset@mail.com" })).toEqual({ status: "limit" });
  });

  // R-USR-55: 5 por hora, aunque pasen mas de 1 minuto entre peticiones
  it("rechaza la sexta peticion dentro de la misma hora", async () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date("2026-11-12T10:00:00Z"));
      for (let i = 0; i < 5; i++) {
        expect(await requestPasswordResetAction({ email: "hora-reset@mail.com" })).toEqual({ status: "sent" });
        vi.advanceTimersByTime(2 * 60_000);
      }
      expect(await requestPasswordResetAction({ email: "hora-reset@mail.com" })).toEqual({ status: "limit" });
      expect(requestPasswordReset).toHaveBeenCalledTimes(5);
    } finally {
      vi.useRealTimers();
    }
  });

  it("valida la entrada con Zod", async () => {
    expect(await requestPasswordResetAction({ email: "no-es-un-email" })).toEqual({
      status: "invalid",
      message: "Correo electrónico no válido",
    });
    expect(requestPasswordReset).not.toHaveBeenCalled();
  });
});

describe("resetPasswordAction", () => {
  const input = { token: "tok", password: "a".repeat(10), confirm: "a".repeat(10) };

  beforeEach(() => {
    resetPassword.mockReset();
    resetPassword.mockResolvedValue({ status: true });
  });

  // R-USR-58
  it("guarda la contraseña nueva con el token", async () => {
    expect(await resetPasswordAction(input)).toEqual({ status: "done" });
    expect(resetPassword.mock.calls[0]![0].body).toEqual({ newPassword: input.password, token: "tok" });
  });

  // R-USR-59: el flujo solo necesita el token; Better Auth crea la cuenta de credenciales si falta (cuenta solo Google)
  it("fija la contraseña sin exigir una contraseña previa de la cuenta", async () => {
    await resetPasswordAction(input);
    expect(Object.keys(resetPassword.mock.calls[0]![0].body).sort()).toEqual(["newPassword", "token"]);
  });

  // R-USR-38
  it("rechaza una contraseña corta sin llamar a Better Auth", async () => {
    const short = "a".repeat(9);
    const result = await resetPasswordAction({ ...input, password: short, confirm: short });
    expect(result.status).toBe("invalid");
    expect(resetPassword).not.toHaveBeenCalled();
  });

  // R-USR-58
  it("rechaza si la repeticion no coincide", async () => {
    expect(await resetPasswordAction({ ...input, confirm: "b".repeat(10) })).toEqual({
      status: "invalid",
      message: "Las contraseñas no coinciden",
    });
    expect(resetPassword).not.toHaveBeenCalled();
  });

  // R-USR-57
  it("devuelve enlace invalido si Better Auth rechaza el token", async () => {
    resetPassword.mockRejectedValueOnce(new Error("INVALID_TOKEN"));
    expect(await resetPasswordAction(input)).toEqual({ status: "link" });
  });

  it("rechaza una entrada que no es un objeto", async () => {
    expect((await resetPasswordAction(null)).status).toBe("invalid");
  });
});

describe("limite por IP (R-USR-68)", () => {
  beforeEach(() => {
    clientIp = null;
    sendVerificationEmail.mockReset();
    sendVerificationEmail.mockResolvedValue({ status: true });
    requestPasswordReset.mockReset();
    requestPasswordReset.mockResolvedValue({ status: true });
    resetPassword.mockReset();
    resetPassword.mockResolvedValue({ status: true });
  });

  // R-USR-68: 10 por hora y IP entre reenvio y recuperacion juntos, con emails distintos
  it("rechaza la peticion 11 de una IP sin enviar nada", async () => {
    clientIp = "203.0.113.10";
    for (let i = 0; i < 5; i++) {
      expect(await resendVerificationAction({ email: `ip-a${i}@mail.com` })).toEqual({ status: "sent" });
      expect(await requestPasswordResetAction({ email: `ip-b${i}@mail.com` })).toEqual({ status: "sent" });
    }
    expect(await resendVerificationAction({ email: "ip-c@mail.com" })).toEqual({ status: "limit" });
    expect(await requestPasswordResetAction({ email: "ip-d@mail.com" })).toEqual({ status: "limit" });
    expect(sendVerificationEmail).toHaveBeenCalledTimes(5);
    expect(requestPasswordReset).toHaveBeenCalledTimes(5);
  });

  // R-USR-68: otra IP no se ve afectada
  it("no limita a otra IP", async () => {
    clientIp = "203.0.113.11";
    expect(await resendVerificationAction({ email: "otra-ip@mail.com" })).toEqual({ status: "sent" });
  });

  // R-USR-68: sin IP (sin gateway delante) no se limita por IP
  it("no aplica el limite por IP si no hay IP", async () => {
    clientIp = null;
    for (let i = 0; i < 12; i++) {
      expect(await requestPasswordResetAction({ email: `sin-ip${i}@mail.com` })).toEqual({ status: "sent" });
    }
  });

  // R-USR-68: 20 por hora y IP para fijar contraseña con token
  it("rechaza el intento 21 de fijar contraseña desde una IP sin llamar a Better Auth", async () => {
    clientIp = "203.0.113.12";
    const password = testPassword();
    const input = { token: "tok", password, confirm: password };
    for (let i = 0; i < 20; i++) expect(await resetPasswordAction(input)).toEqual({ status: "done" });
    expect(await resetPasswordAction(input)).toEqual({ status: "limit" });
    expect(resetPassword).toHaveBeenCalledTimes(20);
  });
});
