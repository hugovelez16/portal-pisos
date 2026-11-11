import { describe, expect, it } from "vitest";
import { parseConfig } from "./config";

const valid = {
  DATABASE_URL: "postgresql://app:app@localhost:5432/app",
  BETTER_AUTH_SECRET: "x".repeat(32),
  BETTER_AUTH_URL: "http://localhost:3000",
};

describe("parseConfig", () => {
  it("acepta una configuracion valida", () => {
    expect(parseConfig(valid).DATABASE_URL).toBe(valid.DATABASE_URL);
  });

  it("falla si el secreto es demasiado corto", () => {
    expect(() => parseConfig({ ...valid, BETTER_AUTH_SECRET: "corto" })).toThrow(/BETTER_AUTH_SECRET/);
  });

  it("falla si falta la URL de la base de datos", () => {
    expect(() => parseConfig({ ...valid, DATABASE_URL: undefined })).toThrow(/DATABASE_URL/);
  });

  // R-USR-35
  it("convierte ADMIN_EMAILS en una lista en minusculas", () => {
    expect(parseConfig({ ...valid, ADMIN_EMAILS: "Ana@Mail.com,b@mail.com" }).ADMIN_EMAILS).toEqual([
      "ana@mail.com",
      "b@mail.com",
    ]);
    expect(parseConfig(valid).ADMIN_EMAILS).toEqual([]);
  });

  // R-USR-06
  it("trata las dos credenciales de Google vacias como no definidas", () => {
    const config = parseConfig({ ...valid, GOOGLE_CLIENT_ID: "", GOOGLE_CLIENT_SECRET: "" });
    expect(config.GOOGLE_CLIENT_ID).toBeUndefined();
    expect(config.GOOGLE_CLIENT_SECRET).toBeUndefined();
  });

  // R-USR-06
  it("falla con las dos o ninguna si solo una credencial de Google tiene valor", () => {
    expect(() => parseConfig({ ...valid, GOOGLE_CLIENT_ID: "id" })).toThrow(/las dos o ninguna/);
    expect(() => parseConfig({ ...valid, GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "" })).toThrow(
      /las dos o ninguna/,
    );
    expect(() => parseConfig({ ...valid, GOOGLE_CLIENT_ID: "", GOOGLE_CLIENT_SECRET: "secret" })).toThrow(
      /las dos o ninguna/,
    );
  });

  // R-USR-06
  it("activa Google con las dos credenciales con valor", () => {
    const config = parseConfig({ ...valid, GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "secret" });
    expect(config.GOOGLE_CLIENT_ID).toBe("id");
    expect(config.GOOGLE_CLIENT_SECRET).toBe("secret");
  });
});
