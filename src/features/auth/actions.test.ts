import { beforeEach, describe, expect, it, vi } from "vitest";

const sendVerificationEmail = vi.fn();

vi.mock("@/server/auth", () => ({ getAuth: () => ({ api: { sendVerificationEmail } }) }));
vi.mock("@/server/auth/verification-state", async () => {
  const { createResendLimiter, createLinkRegistry } = await import("@/domain/email-verification");
  const limiter = createResendLimiter();
  return { getResendLimiter: () => limiter, getLinkRegistry: () => createLinkRegistry() };
});

import { resendVerificationAction } from "./actions";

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
