import { beforeEach, describe, expect, it, vi } from "vitest";

const inserted = vi.fn();
let recentCount = 0;

vi.mock("@/server/auth/authorization", () => ({
  requireUser: async () => ({ id: "actor", role: "user", email: "marta@ejemplo.es", name: "Marta" }),
}));
vi.mock("@/server/db/client", () => ({
  getDb: () => ({
    select: () => ({ from: () => ({ where: async () => [{ total: recentCount }] }) }),
    insert: () => ({
      values: async (values: unknown) => {
        inserted(values);
      },
    }),
  }),
}));

import { submitFeedbackAction } from "./actions";

function form(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

const bug = { kind: "bug", section: "transactions", message: "Al guardar un gasto no se actualiza la lista", path: "/movimientos" };

beforeEach(() => {
  inserted.mockClear();
  recentCount = 0;
  vi.unstubAllEnvs();
});

describe("submitFeedbackAction", () => {
  // R-COM-04: guarda usuario de la sesión, tipo, sección, texto, versión y ruta
  it("guarda el comentario con el usuario de la sesión y la versión", async () => {
    vi.stubEnv("APP_VERSION", "1.2.3");
    const state = await submitFeedbackAction(null, form({ ...bug, owner_id: "otro", ownerId: "otro" }));
    expect(state).toEqual({ ok: true });
    expect(inserted).toHaveBeenCalledWith({
      ownerId: "actor",
      kind: "bug",
      section: "transactions",
      message: bug.message,
      appVersion: "1.2.3",
      path: "/movimientos",
    });
  });

  // R-COM-04: sin APP_VERSION se guarda dev
  it("usa dev si APP_VERSION no está definida", async () => {
    vi.stubEnv("APP_VERSION", "");
    delete process.env.APP_VERSION;
    await submitFeedbackAction(null, form(bug));
    expect(inserted.mock.calls[0]![0]).toMatchObject({ appVersion: "dev" });
  });

  // R-COM-01, R-COM-02, R-COM-11: una pregunta se guarda sin sección y con la ruta
  it("guarda una pregunta sin sección y con la ruta de la página", async () => {
    const state = await submitFeedbackAction(
      null,
      form({ kind: "question", section: "panel", message: "¿Cómo repercuto el agua al inquilino?", path: "/movimientos" }),
    );
    expect(state).toEqual({ ok: true });
    expect(inserted.mock.calls[0]![0]).toMatchObject({ kind: "question", section: null, path: "/movimientos", ownerId: "actor" });
  });

  // R-COM-06: el límite se aplica igual a las preguntas
  it("rechaza una pregunta con 10 envíos en la última hora", async () => {
    recentCount = 10;
    const state = await submitFeedbackAction(null, form({ kind: "question", message: "¿Cómo repercuto el agua?", path: "/panel" }));
    expect(state?.message).toBeTruthy();
    expect(inserted).not.toHaveBeenCalled();
  });

  // R-COM-02: una mejora se guarda sin sección
  it("guarda una mejora sin sección", async () => {
    await submitFeedbackAction(null, form({ ...bug, kind: "improvement" }));
    expect(inserted.mock.calls[0]![0]).toMatchObject({ kind: "improvement", section: null });
  });

  // R-COM-02, R-COM-03: entrada inválida no guarda
  it("rechaza un fallo sin sección y un texto corto sin guardar", async () => {
    const noSection = await submitFeedbackAction(null, form({ ...bug, section: "" }));
    expect(noSection?.fieldErrors?.section).toBeTruthy();
    const short = await submitFeedbackAction(null, form({ ...bug, message: "corto" }));
    expect(short?.fieldErrors?.message).toBeTruthy();
    expect(inserted).not.toHaveBeenCalled();
  });

  // R-COM-06: el décimo pasa
  it("acepta el comentario número 10 de la hora", async () => {
    recentCount = 9;
    expect(await submitFeedbackAction(null, form(bug))).toEqual({ ok: true });
    expect(inserted).toHaveBeenCalledTimes(1);
  });

  // R-COM-06: el undécimo se rechaza con mensaje y no se guarda
  it("rechaza el undécimo comentario de la hora", async () => {
    recentCount = 10;
    const state = await submitFeedbackAction(null, form(bug));
    expect(state?.ok).toBeUndefined();
    expect(state?.message).toMatch(/máximo 10/);
    expect(inserted).not.toHaveBeenCalled();
  });
});
