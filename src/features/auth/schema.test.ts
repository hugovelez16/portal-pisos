import { describe, expect, it } from "vitest";
import { signUpSchema } from "./schema";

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
