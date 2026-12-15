import { describe, expect, it } from "vitest";
import { testPassword } from "@/test/passwords";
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

describe("parseConfig: SMTP", () => {
  const smtp = {
    SMTP_HOST: "smtp.example.test",
    SMTP_PORT: "587",
    SMTP_USER: "usuario",
    SMTP_PASSWORD: testPassword(),
    SMTP_FROM: "Portal <no-reply@example.test>",
  };

  // R-USR-04, R-USR-07: sin SMTP la app arranca y el envio solo avisa en el log.
  it("arranca sin ninguna variable SMTP", () => {
    const config = parseConfig(valid);
    expect(config.SMTP_HOST).toBeUndefined();
    expect(config.SMTP_PORT).toBeUndefined();
  });

  it("trata las cinco variables SMTP vacias como no definidas", () => {
    const empty = Object.fromEntries(Object.keys(smtp).map((key) => [key, ""]));
    const config = parseConfig({ ...valid, ...empty });
    expect(config.SMTP_HOST).toBeUndefined();
    expect(config.SMTP_PORT).toBeUndefined();
  });

  it("acepta las cinco variables SMTP y convierte el puerto en numero", () => {
    const config = parseConfig({ ...valid, ...smtp });
    expect(config.SMTP_HOST).toBe(smtp.SMTP_HOST);
    expect(config.SMTP_PORT).toBe(587);
    expect(config.SMTP_FROM).toBe(smtp.SMTP_FROM);
  });

  it("falla con todas o ninguna si falta alguna variable SMTP", () => {
    for (const key of Object.keys(smtp)) {
      expect(() => parseConfig({ ...valid, ...smtp, [key]: "" })).toThrow(/todas o ninguna/);
    }
    expect(() => parseConfig({ ...valid, SMTP_HOST: "smtp.example.test" })).toThrow(/todas o ninguna/);
  });

  it("falla si el puerto SMTP no es un puerto valido", () => {
    expect(() => parseConfig({ ...valid, ...smtp, SMTP_PORT: "abc" })).toThrow(/SMTP_PORT/);
    expect(() => parseConfig({ ...valid, ...smtp, SMTP_PORT: "70000" })).toThrow(/SMTP_PORT/);
  });
});
