import { beforeEach, describe, expect, it, vi } from "vitest";

const getDb = vi.fn(() => {
  throw new Error("[ERROR] la base no debe tocarse");
});
const requireModuleAdmin = vi.fn();

vi.mock("@/server/auth/authorization", () => ({ requireModuleAdmin: () => requireModuleAdmin() }));
vi.mock("@/server/db/client", () => ({ getDb: () => getDb() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { inviteToBetaAction, revokeBetaAction, updateModuleAction } from "./modules-actions";

function form(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

describe("acciones de modulos con un actor que no es admin", () => {
  beforeEach(() => {
    getDb.mockClear();
    // R-MOD-23: requireModuleAdmin corta con notFound() para el rol `user`.
    requireModuleAdmin.mockRejectedValue(new Error("NEXT_HTTP_ERROR_FALLBACK;404"));
  });

  // R-MOD-23
  it("editar el catalogo se rechaza y no toca la base", async () => {
    const data = form({ status: "available", name: "X", description: "Y", sortOrder: "1" });
    await expect(updateModuleAction("prueba", null, data)).rejects.toThrow("404");
    expect(getDb).not.toHaveBeenCalled();
  });

  // R-MOD-14, R-MOD-23
  it("invitar a una beta se rechaza y no toca la base", async () => {
    await expect(inviteToBetaAction("prueba", null, form({ email: "a@example.com" }))).rejects.toThrow("404");
    expect(getDb).not.toHaveBeenCalled();
  });

  // R-MOD-15, R-MOD-23
  it("quitar una invitacion se rechaza y no toca la base", async () => {
    await expect(revokeBetaAction("prueba", "u1")).rejects.toThrow("404");
    expect(getDb).not.toHaveBeenCalled();
  });
});

describe("validacion de la edicion con admin", () => {
  beforeEach(() => {
    getDb.mockClear();
    requireModuleAdmin.mockResolvedValue({ id: "a1", role: "admin" });
  });

  // R-MOD-05, R-MOD-23
  it("un estado desconocido se rechaza sin escribir", async () => {
    const data = form({ status: "public", name: "X", description: "Y", sortOrder: "1" });
    expect(await updateModuleAction("prueba", null, data)).toEqual({ message: expect.any(String) });
    expect(getDb).not.toHaveBeenCalled();
  });

  // R-MOD-15
  it("un correo invalido se rechaza sin escribir", async () => {
    expect(await inviteToBetaAction("prueba", null, form({ email: "no-es-correo" }))).toEqual({ message: expect.any(String) });
    expect(getDb).not.toHaveBeenCalled();
  });
});
