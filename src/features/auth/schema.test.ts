import { describe, expect, it } from "vitest";
import { requestPasswordResetSchema, resetPasswordSchema, signUpSchema } from "./schema";

const valid = { name: "Ana", email: "ana@mail.com", password: "a".repeat(10) };

describe("signUpSchema", () => {
  it("acepta un alta valida", () => {
    expect(signUpSchema.safeParse(valid).success).toBe(true);
  });

  // R-USR-38
  it("rechaza una contraseña de 9 caracteres", () => {
    expect(signUpSchema.safeParse({ ...valid, password: "a".repeat(9) }).success).toBe(false);
  });

  // R-USR-03
  it("recorta y pasa a minusculas el email", () => {
    const parsed = signUpSchema.parse({ ...valid, email: "  Ana@Mail.com " });
    expect(parsed.email).toBe("ana@mail.com");
  });

  it("exige nombre", () => {
    expect(signUpSchema.safeParse({ ...valid, name: " " }).success).toBe(false);
  });
});

describe("requestPasswordResetSchema", () => {
  // R-USR-03, R-USR-54
  it("recorta y pasa a minusculas el email", () => {
    expect(requestPasswordResetSchema.parse({ email: "  Ana@Mail.com " }).email).toBe("ana@mail.com");
  });

  // R-USR-54
  it("rechaza un email no valido", () => {
    expect(requestPasswordResetSchema.safeParse({ email: "no-es-email" }).success).toBe(false);
  });
});

describe("resetPasswordSchema", () => {
  const ok = { token: "abc", password: "a".repeat(10), confirm: "a".repeat(10) };

  it("acepta una contraseña nueva valida y repetida", () => {
    expect(resetPasswordSchema.safeParse(ok).success).toBe(true);
  });

  // R-USR-38
  it("rechaza una contraseña de 9 caracteres", () => {
    const short = "a".repeat(9);
    expect(resetPasswordSchema.safeParse({ ...ok, password: short, confirm: short }).success).toBe(false);
  });

  // R-USR-58
  it("rechaza si la repeticion no coincide", () => {
    const parsed = resetPasswordSchema.safeParse({ ...ok, confirm: "b".repeat(10) });
    expect(parsed.success).toBe(false);
    expect(parsed.error?.issues[0]?.message).toBe("Las contraseñas no coinciden");
  });

  it("exige el token", () => {
    expect(resetPasswordSchema.safeParse({ ...ok, token: "" }).success).toBe(false);
  });
});
