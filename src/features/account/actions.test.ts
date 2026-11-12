import { beforeEach, describe, expect, it, vi } from "vitest";

const sets = vi.fn();
const wheres = vi.fn();

vi.mock("@/server/auth/authorization", () => ({ requireUser: async () => ({ id: "actor", role: "user" }) }));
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

import { updateNoticeDaysAction, updateProfileAction } from "./actions";

function form(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

beforeEach(() => {
  sets.mockClear();
  wheres.mockClear();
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
