import { describe, expect, it } from "vitest";
import { RESET_LINK_TTL_SECONDS, classifyResetLink } from "./password-reset";

describe("RESET_LINK_TTL_SECONDS", () => {
  // R-USR-56
  it("es de 1 hora", () => {
    expect(RESET_LINK_TTL_SECONDS).toBe(3600);
  });
});

describe("classifyResetLink", () => {
  const now = new Date("2026-11-12T10:00:00Z");

  // R-USR-56
  it("acepta un enlace vigente", () => {
    expect(classifyResetLink({ expiresAt: new Date("2026-11-12T10:00:01Z"), now })).toBe("valido");
  });

  // R-USR-56, R-USR-57
  it("marca como caducado un enlace pasada su hora", () => {
    expect(classifyResetLink({ expiresAt: new Date("2026-11-12T09:59:59Z"), now })).toBe("caducado");
  });

  // R-USR-57: sin fila el enlace ya se uso o nunca existio
  it("marca como usado o no valido un enlace sin registro", () => {
    expect(classifyResetLink({ expiresAt: null, now })).toBe("usado-o-no-valido");
  });
});
