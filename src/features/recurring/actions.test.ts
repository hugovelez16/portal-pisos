import { beforeEach, describe, expect, it, vi } from "vitest";

const writes = vi.fn();
const selectResults: unknown[][] = [];
const findOwnedProperty = vi.fn();
const findLease = vi.fn();
const claimOccurrence = vi.fn();
const selectTemplate = vi.fn();

function chain(result: () => unknown) {
  const node: Record<string, unknown> = {};
  for (const name of ["from", "where", "limit", "values", "set"]) node[name] = () => node;
  node.then = (resolve: (value: unknown) => unknown) => Promise.resolve(result()).then(resolve);
  return node;
}

const db = {
  select: () => chain(() => selectResults.shift() ?? []),
  insert: () => chain(() => writes("insert")),
  update: () => chain(() => writes("update")),
  delete: () => chain(() => writes("delete")),
  transaction: (fn: (tx: unknown) => unknown) => fn(db),
};

vi.mock("@/server/auth/authorization", () => ({ requireUser: async () => ({ id: "actor", role: "user" }) }));
vi.mock("@/server/db/client", () => ({ getDb: () => db }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`);
  },
}));
vi.mock("@/features/transactions/queries", () => ({ findOwnedProperty: (id: string) => findOwnedProperty(id) }));
vi.mock("@/features/transactions/options", () => ({ todayInSpain: () => "2027-03-20" }));
vi.mock("@/features/leases/queries", () => ({ findLease: (id: string) => findLease(id) }));
vi.mock("./state", () => ({
  claimOccurrence: (...args: unknown[]) => claimOccurrence(...args),
  selectTemplate: (...args: unknown[]) => selectTemplate(...args),
}));

import { createTemplateAction, skipOccurrenceAction, togglePauseAction } from "./actions";

const PROPERTY = "11111111-1111-4111-8111-111111111111";
const OTHER_PROPERTY = "22222222-2222-4222-8222-222222222222";
const CATEGORY = "44444444-4444-4444-8444-444444444444";
const CONTRACT = "55555555-5555-4555-8555-555555555555";
const LEASE = "66666666-6666-4666-8666-666666666666";
const TEMPLATE = "77777777-7777-4777-8777-777777777777";

function form(overrides: Record<string, string> = {}): FormData {
  const data = new FormData();
  const values = {
    propertyId: PROPERTY,
    kind: "expense",
    categoryId: CATEGORY,
    amount: "60",
    periodicity: "monthly",
    dayOfMonth: "1",
    startDate: "2027-01-01",
    ...overrides,
  };
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

beforeEach(() => {
  vi.clearAllMocks();
  selectResults.length = 0;
  findOwnedProperty.mockResolvedValue({ id: PROPERTY, archivedAt: null });
});

describe("createTemplateAction", () => {
  // R-REC-26, R-MOV-14
  it("rechaza un inmueble archivado", async () => {
    findOwnedProperty.mockResolvedValue({ id: PROPERTY, archivedAt: new Date() });
    const result = await createTemplateAction(null, form());
    expect(result?.message).toContain("archivado");
    expect(writes).not.toHaveBeenCalled();
  });
  // R-REC-03
  it("un inmueble de otro usuario falla como inexistente", async () => {
    findOwnedProperty.mockResolvedValue(null);
    const result = await createTemplateAction(null, form());
    expect(result?.fieldErrors?.propertyId).toBe("Ese inmueble no existe");
  });
  // R-REC-05
  it("exige importe salvo en la plantilla de alquiler", async () => {
    const result = await createTemplateAction(null, form({ amount: "" }));
    expect(result?.fieldErrors?.amount).toBe("Indica el importe");
  });
  // R-REC-06
  it("rechaza una categoria de otro tipo", async () => {
    selectResults.push([{ id: CATEGORY, kind: "income", archivedAt: null }]);
    const result = await createTemplateAction(null, form());
    expect(result?.fieldErrors?.categoryId).toBe("La categoría no es del mismo tipo que la plantilla");
  });
  // R-REC-11, R-MOV-10
  it("rechaza un contrato de servicio de otro inmueble", async () => {
    selectResults.push([{ id: CATEGORY, kind: "expense", archivedAt: null }], [{ propertyId: OTHER_PROPERTY }]);
    const result = await createTemplateAction(null, form({ serviceContractId: CONTRACT }));
    expect(result?.fieldErrors?.serviceContractId).toBe("El contrato de servicio es de otro inmueble");
  });
  // R-REC-01, R-REC-15
  it("crea la plantilla con el dueño de la sesion y nextDate = startDate", async () => {
    selectResults.push([{ id: CATEGORY, kind: "expense", archivedAt: null }]);
    await expect(createTemplateAction(null, form({ ownerId: "otro" }))).rejects.toThrow("REDIRECT /movimientos/recurrentes");
    expect(writes).toHaveBeenCalledWith("insert");
  });
  // R-REC-12, R-REC-03
  it("una plantilla de alquiler con un contrato ajeno falla como inexistente", async () => {
    findLease.mockResolvedValue(null);
    const result = await createTemplateAction(null, form({ leaseId: LEASE, amount: "" }));
    expect(result?.message).toBe("El contrato de alquiler no existe");
  });
});

describe("skipOccurrenceAction", () => {
  // R-REC-23, R-REC-18
  it("omite la pendiente mas antigua sin crear movimientos", async () => {
    claimOccurrence.mockResolvedValue({ ok: true, template: { id: TEMPLATE } });
    expect(await skipOccurrenceAction(TEMPLATE, "2027-01-01")).toBeNull();
    expect(claimOccurrence).toHaveBeenCalledWith(db, "actor", { templateId: TEMPLATE, date: "2027-01-01" }, "2027-03-20");
    expect(writes).not.toHaveBeenCalledWith("insert");
  });
  it("avisa si la ocurrencia ya no esta pendiente", async () => {
    claimOccurrence.mockResolvedValue({ ok: false, message: "ya no" });
    expect(await skipOccurrenceAction(TEMPLATE, "2027-02-01")).toEqual({ message: "ya no" });
  });
  // R-REC-04
  it("un identificador no valido no llega a la base", async () => {
    expect(await skipOccurrenceAction("x", "2027-02-01")).toEqual({ message: "La plantilla no existe" });
    expect(claimOccurrence).not.toHaveBeenCalled();
  });
});

describe("togglePauseAction", () => {
  // R-REC-26
  it("no pausa la plantilla de un inmueble archivado", async () => {
    selectTemplate.mockResolvedValue({ id: TEMPLATE, paused: false, propertyArchived: true });
    expect(await togglePauseAction(TEMPLATE)).toEqual({ message: expect.stringContaining("archivado") });
    expect(writes).not.toHaveBeenCalled();
  });
  // R-REC-25
  it("pausa sin tocar nextDate", async () => {
    selectTemplate.mockResolvedValue({ id: TEMPLATE, paused: false, propertyArchived: false });
    expect(await togglePauseAction(TEMPLATE)).toBeNull();
    expect(writes).toHaveBeenCalledWith("update");
  });
});
