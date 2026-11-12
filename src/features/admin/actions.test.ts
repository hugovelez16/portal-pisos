import { beforeEach, describe, expect, it, vi } from "vitest";

const getDb = vi.fn(() => {
  throw new Error("[ERROR] la base no debe tocarse");
});
const requireAdmin = vi.fn();
const findAccount = vi.fn();
const deleteAccount = vi.fn();

vi.mock("@/server/auth/authorization", () => ({ requireAdmin: () => requireAdmin() }));
vi.mock("@/server/db/client", () => ({ getDb: () => getDb() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("./queries", () => ({ findAccount: (id: string) => findAccount(id) }));
vi.mock("@/server/account-deletion", () => ({ deleteAccount: (...args: unknown[]) => deleteAccount(...args) }));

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

describe("eliminar desde /admin", () => {
  // R-USR-25, R-USR-43: borrado inmediato con la función compartida de borrado en cascada
  it("borra la cuenta al momento con deleteAccount", async () => {
    const db = { marker: "db" };
    getDb.mockReturnValueOnce(db as never);
    requireAdmin.mockResolvedValue({ id: "a1", role: "admin", email: "admin@x", name: "Admin" });
    findAccount.mockResolvedValue({ id: "u1", role: "user" });
    expect(await deleteAccountAction("u1")).toBeNull();
    expect(deleteAccount).toHaveBeenCalledWith(db, "u1");
  });
});
