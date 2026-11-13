import { describe, expect, it } from "vitest";
import { addPasswordSchema, changePasswordSchema, noticeSchema, profileSchema } from "./schema";

const TOO_SHORT = "corta"; // 5 caracteres, menos que el minimo de R-USR-38

describe("profileSchema", () => {
  // R-USR-46: name obligatorio y sin espacios en los extremos
  it("recorta el nombre", () => {
    expect(profileSchema.parse({ name: "  Marta López " })).toEqual({ name: "Marta López" });
  });
  it("rechaza vacio, solo espacios y ausente", () => {
    expect(profileSchema.safeParse({ name: "" }).success).toBe(false);
    expect(profileSchema.safeParse({ name: "   " }).success).toBe(false);
    expect(profileSchema.safeParse({}).success).toBe(false);
  });
});

describe("noticeSchema", () => {
  // R-USR-46: entero de 7 a 180
  it("acepta los bordes como texto de formulario", () => {
    expect(noticeSchema.parse({ expiryNoticeDays: "7" })).toEqual({ expiryNoticeDays: 7 });
    expect(noticeSchema.parse({ expiryNoticeDays: "180" })).toEqual({ expiryNoticeDays: 180 });
  });
  it("rechaza fuera de rango, decimales, vacio y texto", () => {
    for (const value of ["5", "6", "181", "200", "60.5", "", "  ", "abc", null]) {
      expect(noticeSchema.safeParse({ expiryNoticeDays: value }).success, String(value)).toBe(false);
    }
  });
});

describe("changePasswordSchema", () => {
  const valid = { current: "clave-actual-1", password: "clave-nueva-1234", confirm: "clave-nueva-1234" };
  // R-USR-61: actual obligatoria, nueva de 10+ caracteres y repetida igual
  it("acepta actual, nueva y repetición iguales", () => {
    expect(changePasswordSchema.parse(valid)).toEqual(valid);
  });
  it("rechaza la actual vacía", () => {
    expect(changePasswordSchema.safeParse({ ...valid, current: "" }).success).toBe(false);
  });
  // R-USR-38
  it("rechaza una nueva de 9 caracteres y acepta 10", () => {
    expect(changePasswordSchema.safeParse({ ...valid, password: "a".repeat(9), confirm: "a".repeat(9) }).success).toBe(false);
    expect(changePasswordSchema.safeParse({ ...valid, password: "a".repeat(10), confirm: "a".repeat(10) }).success).toBe(true);
  });
  it("rechaza una repetición distinta y marca el campo confirm", () => {
    const result = changePasswordSchema.safeParse({ ...valid, confirm: "otra-clave-1234" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["confirm"]);
  });
});

describe("addPasswordSchema", () => {
  // R-USR-63: sin contraseña actual; nueva de 10+ caracteres y repetida igual
  it("acepta nueva y repetición iguales sin pedir la actual", () => {
    expect(addPasswordSchema.parse({ password: "clave-nueva-1234", confirm: "clave-nueva-1234" })).toEqual({
      password: "clave-nueva-1234",
      confirm: "clave-nueva-1234",
    });
  });
  it("rechaza corta o distinta", () => {
    expect(addPasswordSchema.safeParse({ password: TOO_SHORT, confirm: TOO_SHORT }).success).toBe(false);
    expect(addPasswordSchema.safeParse({ password: "clave-nueva-1234", confirm: "x" }).success).toBe(false);
  });
});
