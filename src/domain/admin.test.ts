import { describe, expect, it } from "vitest";
import { ACTIVE_WINDOW_DAYS, activeSince, canModerateAccount, parseBanReason } from "./admin";

const admin = { id: "a1", role: "admin" } as const;

describe("canModerateAccount", () => {
  // R-USR-19
  it("permite al admin moderar a un usuario", () => {
    expect(canModerateAccount(admin, { id: "u1", role: "user" })).toEqual({ ok: true });
  });

  // R-USR-36
  it("rechaza moderar a otro admin", () => {
    expect(canModerateAccount(admin, { id: "a2", role: "admin" })).toEqual({
      ok: false,
      message: "No se puede bloquear ni eliminar a un administrador",
    });
  });

  // R-USR-36
  it("rechaza moderarse a uno mismo", () => {
    expect(canModerateAccount(admin, { id: "a1", role: "admin" }).ok).toBe(false);
    expect(canModerateAccount(admin, { id: "a1", role: "user" }).ok).toBe(false);
  });

  // R-USR-16
  it("rechaza si el actor no es admin", () => {
    expect(canModerateAccount({ id: "u9", role: "user" }, { id: "u1", role: "user" }).ok).toBe(false);
  });
});

describe("parseBanReason", () => {
  // R-USR-39
  it("exige un motivo no vacio", () => {
    expect(parseBanReason("")).toEqual({ ok: false, message: "El motivo del bloqueo es obligatorio" });
    expect(parseBanReason("   ")).toEqual({ ok: false, message: "El motivo del bloqueo es obligatorio" });
    expect(parseBanReason(null)).toEqual({ ok: false, message: "El motivo del bloqueo es obligatorio" });
  });

  it("recorta el motivo", () => {
    expect(parseBanReason("  spam  ")).toEqual({ ok: true, reason: "spam" });
  });
});

describe("activeSince", () => {
  // R-USR-18
  it("resta la ventana de usuarios activos", () => {
    const now = new Date("2026-11-11T12:00:00Z");
    expect(ACTIVE_WINDOW_DAYS).toBe(30);
    expect(activeSince(now).toISOString()).toBe("2026-10-12T12:00:00.000Z");
  });
});
