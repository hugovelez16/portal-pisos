import { beforeEach, describe, expect, it, vi } from "vitest";

const getDb = vi.fn(() => {
  throw new Error("[ERROR] la base no debe tocarse");
});
const requireAdmin = vi.fn();

vi.mock("@/server/auth/authorization", () => ({ requireAdmin: () => requireAdmin() }));
vi.mock("@/server/db/client", () => ({ getDb: () => getDb() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { banAccountAction, deleteAccountAction, unbanAccountAction } from "./actions";

describe("acciones de admin con un actor que no es admin", () => {
  beforeEach(() => {
    getDb.mockClear();
    // R-USR-16: requireAdmin corta con notFound() para el rol `user`.
    requireAdmin.mockRejectedValue(new Error("NEXT_HTTP_ERROR_FALLBACK;404"));
  });

  // R-USR-16, R-USR-19
  it("bloquear se rechaza y no toca la base", async () => {
    const form = new FormData();
    form.set("reason", "spam");
    await expect(banAccountAction("u1", null, form)).rejects.toThrow("404");
    expect(getDb).not.toHaveBeenCalled();
  });

  // R-USR-16, R-USR-19
  it("desbloquear se rechaza y no toca la base", async () => {
    await expect(unbanAccountAction("u1")).rejects.toThrow("404");
    expect(getDb).not.toHaveBeenCalled();
  });

  // R-USR-16, R-USR-19
  it("eliminar se rechaza y no toca la base", async () => {
    await expect(deleteAccountAction("u1")).rejects.toThrow("404");
    expect(getDb).not.toHaveBeenCalled();
  });
});
