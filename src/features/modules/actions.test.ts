import { beforeEach, describe, expect, it, vi } from "vitest";

const requireUser = vi.fn();
const findModuleAccess = vi.fn();
const onConflictDoUpdate = vi.fn();
const values = vi.fn(() => ({ onConflictDoUpdate }));
const insert = vi.fn(() => ({ values }));

vi.mock("@/server/auth/authorization", () => ({ requireUser: () => requireUser() }));
vi.mock("@/server/auth/modules", () => ({ findModuleAccess: (...args: unknown[]) => findModuleAccess(...args) }));
vi.mock("@/server/db/client", () => ({ getDb: () => ({ insert }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/modules/registry", () => ({ getModuleDefinition: (code: string) => (code === "prueba" ? {} : null) }));

import { disableModuleAction, enableModuleAction } from "./actions";

const actor = { id: "u1", name: "U", email: "u@x", role: "user" };

async function rejects404(promise: Promise<unknown>): Promise<boolean> {
  try {
    await promise;
    return false;
  } catch (error) {
    return String((error as { digest?: string }).digest ?? error).includes("404");
  }
}

describe("activar y desactivar modulos", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireUser.mockResolvedValue(actor);
  });

  // R-MOD-09, R-MOD-21
  it("activar crea la fila con el owner_id de la sesion y sin tocar betaGranted", async () => {
    findModuleAccess.mockResolvedValue({ status: "available", betaGranted: false, enabled: false });
    await enableModuleAction("prueba");
    expect(findModuleAccess).toHaveBeenCalledWith("u1", "prueba");
    const inserted = (values.mock.calls[0] as unknown as [Record<string, unknown>])[0];
    expect(inserted).toMatchObject({ ownerId: "u1", moduleCode: "prueba", enabled: true });
    expect(inserted).not.toHaveProperty("betaGranted");
    const update = (onConflictDoUpdate.mock.calls[0] as unknown as [{ set: Record<string, unknown> }])[0].set;
    expect(update).toHaveProperty("enabledAt");
    expect(update).not.toHaveProperty("betaGranted");
  });

  // R-MOD-10, R-MOD-12
  it("desactivar solo pone enabled en false", async () => {
    findModuleAccess.mockResolvedValue({ status: "available", betaGranted: false, enabled: true });
    await disableModuleAction("prueba");
    const update = (onConflictDoUpdate.mock.calls[0] as unknown as [{ set: Record<string, unknown> }])[0].set;
    expect(update).toEqual({ enabled: false });
  });

  // R-MOD-11
  it("repetir el estado no escribe", async () => {
    findModuleAccess.mockResolvedValue({ status: "available", betaGranted: false, enabled: true });
    await enableModuleAction("prueba");
    findModuleAccess.mockResolvedValue({ status: "available", betaGranted: false, enabled: false });
    await disableModuleAction("prueba");
    expect(insert).not.toHaveBeenCalled();
  });

  // R-MOD-08
  it("activar un hidden o un beta sin invitacion es 404 y no escribe", async () => {
    findModuleAccess.mockResolvedValue({ status: "hidden", betaGranted: false, enabled: false });
    expect(await rejects404(enableModuleAction("prueba"))).toBe(true);
    findModuleAccess.mockResolvedValue({ status: "beta", betaGranted: false, enabled: false });
    expect(await rejects404(enableModuleAction("prueba"))).toBe(true);
    expect(insert).not.toHaveBeenCalled();
  });

  // R-MOD-07, R-MOD-08
  it("un codigo sin registro, sin fila o malformado es 404", async () => {
    expect(await rejects404(enableModuleAction("otro"))).toBe(true);
    expect(await rejects404(enableModuleAction("../x"))).toBe(true);
    findModuleAccess.mockResolvedValue(null);
    expect(await rejects404(enableModuleAction("prueba"))).toBe(true);
    expect(insert).not.toHaveBeenCalled();
  });
});
