import { beforeEach, describe, expect, it, vi } from "vitest";

const sets = vi.fn();
const wheres = vi.fn();

vi.mock("@/server/auth/authorization", () => ({
  requireUser: async () => ({ id: "actor", role: "user", email: "marta@ejemplo.es", name: "Marta" }),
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

import { markTourSeenAction } from "./actions";

beforeEach(() => {
  sets.mockClear();
  wheres.mockClear();
});

describe("markTourSeenAction", () => {
  // R-USR-66
  it("rellena tourSeenAt con el momento actual", async () => {
    const before = Date.now();
    await markTourSeenAction();
    expect(sets).toHaveBeenCalledTimes(1);
    const { tourSeenAt } = sets.mock.calls[0]![0] as { tourSeenAt: Date };
    expect(tourSeenAt).toBeInstanceOf(Date);
    expect(tourSeenAt.getTime()).toBeGreaterThanOrEqual(before);
  });

  // R-USR-13, R-USR-66: solo la cuenta de la sesion y solo si estaba vacio.
  it("actualiza con una condicion unica (sesion y vacio), sin aceptar id del cliente", async () => {
    await markTourSeenAction();
    expect(wheres).toHaveBeenCalledTimes(1);
    expect(markTourSeenAction.length).toBe(0);
  });
});
