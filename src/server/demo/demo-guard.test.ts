import { describe, expect, it } from "vitest";
import { assertDemoSeedAllowed, databaseHost, demoSeedRefusal, isLocalHost } from "./demo-guard";

describe("demoSeedRefusal", () => {
  it("se niega con NODE_ENV=production aunque la base sea local", () => {
    expect(demoSeedRefusal({ NODE_ENV: "production", DATABASE_URL: "postgres://u:p@localhost:5432/app" })).toMatch(
      /production/,
    );
  });

  it("se niega con un host remoto", () => {
    expect(demoSeedRefusal({ DATABASE_URL: "postgres://u:p@db.ejemplo.com:5432/app" })).toMatch(/no local/);
    expect(demoSeedRefusal({ DATABASE_URL: "postgres://u:p@10.0.0.5:5432/app" })).toMatch(/no local/);
  });

  it("se niega sin DATABASE_URL o con una ilegible", () => {
    expect(demoSeedRefusal({})).toMatch(/sin definir/);
    expect(demoSeedRefusal({ DATABASE_URL: "no-es-una-url" })).toMatch(/no se puede leer/);
  });

  it("permite loopback y el servicio de compose", () => {
    for (const host of ["localhost", "127.0.0.1", "postgres"]) {
      expect(demoSeedRefusal({ NODE_ENV: "development", DATABASE_URL: `postgres://u:p@${host}:5432/app` })).toBeNull();
    }
  });

  it("assertDemoSeedAllowed lanza con produccion", () => {
    expect(() => assertDemoSeedAllowed({ NODE_ENV: "production", DATABASE_URL: "postgres://u:p@localhost/app" })).toThrow(
      /solo se ejecuta en local/,
    );
  });
});

describe("databaseHost e isLocalHost", () => {
  it("lee el host y distingue local de remoto", () => {
    expect(databaseHost("postgres://u:p@Localhost:5432/app")).toBe("localhost");
    expect(isLocalHost("localhost")).toBe(true);
    expect(isLocalHost("db.ejemplo.com")).toBe(false);
    expect(isLocalHost("10.0.0.5")).toBe(false);
  });
});
