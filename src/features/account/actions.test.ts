import { beforeEach, describe, expect, it, vi } from "vitest";

const sets = vi.fn();
const wheres = vi.fn();

const scheduleAccountDeletion = vi.fn();
const redirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT;${url}`);
});
const deletedCookies = vi.fn();

vi.mock("@/server/auth/authorization", () => ({
  requireUser: async () => ({ id: "actor", role: "user", email: "marta@ejemplo.es", name: "Marta" }),
}));
vi.mock("@/server/account-deletion", () => ({
  scheduleAccountDeletion: (...args: unknown[]) => scheduleAccountDeletion(...args),
}));
vi.mock("next/navigation", () => ({ redirect: (url: string) => redirect(url) }));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    getAll: () => [{ name: "better-auth.session_token" }, { name: "theme" }],
    delete: (name: string) => deletedCookies(name),
  }),
}));
vi.mock("@/server/db/client", () => ({
  getDb: () => ({
    update: () => ({
      set: (values: unknown) => {
        sets(values);
        return { where: (condition: unknown) => Promise.resolve(wheres(condition)) };
      },
    }),
  }),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { scheduleDeletionAction, updateNoticeDaysAction, updateProfileAction } from "./actions";

function form(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

beforeEach(() => {
  sets.mockClear();
  wheres.mockClear();
  scheduleAccountDeletion.mockClear();
  redirect.mockClear();
  deletedCookies.mockClear();
});

describe("updateProfileAction", () => {
  // R-USR-46: name obligatorio y recortado
  it("guarda el nombre recortado", async () => {
    expect(await updateProfileAction(null, form({ name: "  Marta  " }))).toEqual({ ok: true });
    expect(sets).toHaveBeenCalledWith(expect.objectContaining({ name: "Marta" }));
    expect(wheres).toHaveBeenCalledTimes(1);
  });
  it("rechaza un nombre vacio sin escribir", async () => {
    const result = await updateProfileAction(null, form({ name: "   " }));
    expect(result?.fieldErrors?.name).toBe("Escribe tu nombre");
    expect(sets).not.toHaveBeenCalled();
  });
});

describe("updateNoticeDaysAction", () => {
  // R-USR-46
  it("guarda un valor valido", async () => {
    expect(await updateNoticeDaysAction(null, form({ expiryNoticeDays: "90" }))).toEqual({ ok: true });
    expect(sets).toHaveBeenCalledWith(expect.objectContaining({ expiryNoticeDays: 90 }));
  });
  it.each(["5", "200", "60.5", ""])("rechaza %j sin escribir", async (value) => {
    const result = await updateNoticeDaysAction(null, form({ expiryNoticeDays: value }));
    expect(result?.fieldErrors?.expiryNoticeDays).toBeTruthy();
    expect(sets).not.toHaveBeenCalled();
  });
});

describe("scheduleDeletionAction", () => {
  // R-USR-40: otro email se rechaza sin tocar nada
  it.each(["otra@ejemplo.es", "", "   "])("rechaza el email %j", async (email) => {
    const result = await scheduleDeletionAction(null, form({ email }));
    expect(result?.fieldErrors?.email).toBeTruthy();
    expect(scheduleAccountDeletion).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
  });

  // R-USR-24: el usuario elimina su propia cuenta desde la app.
  // R-USR-40, R-USR-41: email sin distinguir mayúsculas; programa a 30 días y cierra sesiones
  it("con el email de la cuenta en otras mayúsculas programa el borrado de la cuenta de la sesión", async () => {
    const before = Date.now();
    await expect(scheduleDeletionAction(null, form({ email: " Marta@Ejemplo.ES " }))).rejects.toThrow("NEXT_REDIRECT");
    expect(scheduleAccountDeletion).toHaveBeenCalledTimes(1);
    const [, userId, at] = scheduleAccountDeletion.mock.calls[0] as [unknown, string, Date];
    expect(userId).toBe("actor");
    const days = (at.getTime() - before) / 86_400_000;
    expect(days).toBeGreaterThanOrEqual(30);
    expect(days).toBeLessThan(30.001);
    expect(deletedCookies).toHaveBeenCalledWith("better-auth.session_token");
    expect(deletedCookies).not.toHaveBeenCalledWith("theme");
    expect(redirect).toHaveBeenCalledWith(expect.stringMatching(/^\/borrado-programado\?fecha=\d{4}-\d{2}-\d{2}T/));
  });

  // R-USR-13: el formulario no puede elegir otra cuenta
  it("ignora cualquier id de cuenta que llegue en el formulario", async () => {
    await expect(scheduleDeletionAction(null, form({ email: "marta@ejemplo.es", userId: "otro", id: "otro" }))).rejects.toThrow(
      "NEXT_REDIRECT",
    );
    expect(scheduleAccountDeletion.mock.calls[0]![1]).toBe("actor");
  });
});
