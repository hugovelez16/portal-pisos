import { describe, expect, it } from "vitest";
import { noticeSchema, profileSchema } from "./schema";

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
