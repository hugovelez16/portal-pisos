import { beforeEach, describe, expect, it, vi } from "vitest";

const findModuleAccess = vi.fn();
vi.mock("./modules", () => ({ findModuleAccess: (...args: unknown[]) => findModuleAccess(...args) }));
vi.mock("./session", () => ({ getSessionUser: vi.fn() }));
vi.mock("@/modules/registry", () => ({
  getModuleDefinition: (code: string) => (code === "prueba" ? {} : null),
}));

import { requireModule } from "./authorization";

const user = { id: "u1", name: "U", email: "u@x", role: "user" } as const;
const admin = { id: "a1", name: "A", email: "a@x", role: "admin" } as const;

async function is404(promise: Promise<unknown>): Promise<boolean> {
  try {
    await promise;
    return false;
  } catch (error) {
    return String((error as { digest?: string }).digest ?? error).includes("404");
  }
}

describe("requireModule", () => {
  beforeEach(() => findModuleAccess.mockReset());

  // R-MOD-17
  it("deja pasar un modulo available activado", async () => {
    findModuleAccess.mockResolvedValue({ status: "available", betaGranted: false, enabled: true });
    await expect(requireModule(user, "prueba")).resolves.toBeUndefined();
    expect(findModuleAccess).toHaveBeenCalledWith("u1", "prueba");
  });

  // R-MOD-17
  it("404 si el modulo no existe en la base", async () => {
    findModuleAccess.mockResolvedValue(null);
    expect(await is404(requireModule(user, "prueba"))).toBe(true);
  });

  // R-MOD-07: codigo sin entrada en el registro, aunque la fila exista
  it("404 si el codigo no esta en el registro y no consulta la base", async () => {
    expect(await is404(requireModule(user, "otro"))).toBe(true);
    expect(findModuleAccess).not.toHaveBeenCalled();
  });

  // R-MOD-17
  it("404 si no esta activado", async () => {
    findModuleAccess.mockResolvedValue({ status: "available", betaGranted: false, enabled: false });
    expect(await is404(requireModule(user, "prueba"))).toBe(true);
  });

  // R-MOD-17
  it("404 si esta apagado aunque lo tuviera activo, tambien para el admin", async () => {
    findModuleAccess.mockResolvedValue({ status: "disabled", betaGranted: true, enabled: true });
    expect(await is404(requireModule(user, "prueba"))).toBe(true);
    expect(await is404(requireModule(admin, "prueba"))).toBe(true);
  });

  // R-MOD-17
  it("404 en beta sin invitacion y paso con invitacion", async () => {
    findModuleAccess.mockResolvedValue({ status: "beta", betaGranted: false, enabled: true });
    expect(await is404(requireModule(user, "prueba"))).toBe(true);
    findModuleAccess.mockResolvedValue({ status: "beta", betaGranted: true, enabled: true });
    await expect(requireModule(user, "prueba")).resolves.toBeUndefined();
  });

  // R-MOD-17: hidden no es para usuarios
  it("404 en hidden para un usuario normal", async () => {
    findModuleAccess.mockResolvedValue({ status: "hidden", betaGranted: false, enabled: true });
    expect(await is404(requireModule(user, "prueba"))).toBe(true);
  });

  // R-MOD-18
  it("el admin pasa en hidden activado y recibe 404 si no lo activo", async () => {
    findModuleAccess.mockResolvedValue({ status: "hidden", betaGranted: false, enabled: true });
    await expect(requireModule(admin, "prueba")).resolves.toBeUndefined();
    findModuleAccess.mockResolvedValue({ status: "hidden", betaGranted: false, enabled: false });
    expect(await is404(requireModule(admin, "prueba"))).toBe(true);
  });
});
