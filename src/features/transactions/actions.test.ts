import { beforeEach, describe, expect, it, vi } from "vitest";

const writes = vi.fn();
const selectResults: unknown[][] = [];
const findOwnedProperty = vi.fn();
const findTransaction = vi.fn();

function chain(result: () => unknown) {
  const node: Record<string, unknown> = {};
  for (const name of ["from", "where", "limit", "values", "set"]) node[name] = () => node;
  node.then = (resolve: (value: unknown) => unknown) => Promise.resolve(result()).then(resolve);
  return node;
}

vi.mock("@/server/auth/authorization", () => ({ requireUser: async () => ({ id: "actor", role: "user" }) }));
vi.mock("@/server/db/client", () => ({
  getDb: () => ({
    select: () => chain(() => selectResults.shift() ?? []),
    insert: () => chain(() => writes("insert")),
    update: () => chain(() => writes("update")),
  }),
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`);
  },
}));
vi.mock("./queries", () => ({
  findOwnedProperty: (id: string) => findOwnedProperty(id),
  findTransaction: (id: string) => findTransaction(id),
}));

import { createTransactionAction, updateTransactionAction } from "./actions";

const PROPERTY = "11111111-1111-4111-8111-111111111111";
const CATEGORY = "44444444-4444-4444-8444-444444444444";
const CONTRACT = "55555555-5555-4555-8555-555555555555";

function form(): FormData {
  const data = new FormData();
  const values = { propertyId: PROPERTY, kind: "expense", date: "2026-11-01", amount: "10", categoryId: CATEGORY, serviceContractId: CONTRACT };
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

const category = { id: CATEGORY, kind: "expense", archivedAt: null };

beforeEach(() => {
  vi.clearAllMocks();
  selectResults.length = 0;
  findOwnedProperty.mockResolvedValue({ id: PROPERTY, archivedAt: null });
});

describe("enlace de un movimiento con un contrato de servicio", () => {
  // R-MOV-03: un contrato de otro usuario falla como inexistente.
  it("rechaza un contrato ajeno o inexistente", async () => {
    selectResults.push([category], []);
    const result = await createTransactionAction(null, form());
    expect(result?.fieldErrors?.serviceContractId).toBe("Ese contrato de servicio no existe");
    expect(writes).not.toHaveBeenCalled();
  });
  // R-MOV-10
  it("rechaza un contrato de otro inmueble", async () => {
    selectResults.push([category], [{ propertyId: "99999999-9999-4999-8999-999999999999" }]);
    const result = await createTransactionAction(null, form());
    expect(result?.fieldErrors?.serviceContractId).toBe("El contrato de servicio es de otro inmueble");
    expect(writes).not.toHaveBeenCalled();
  });
  // R-MOV-09
  it("rechaza serviceContractId en un movimiento que ya enlaza un alquiler", async () => {
    findTransaction.mockResolvedValue({ id: "t1", propertyId: PROPERTY, categoryId: CATEGORY, leaseId: "l1" });
    const result = await updateTransactionAction("t1", null, form());
    expect(result?.message).toMatch(/cobro de alquiler/);
    expect(writes).not.toHaveBeenCalled();
  });
  // R-MOV-09, R-MOV-10, R-MOV-11: un contrato del mismo inmueble se acepta.
  it("acepta un contrato del mismo inmueble", async () => {
    selectResults.push([category], [{ propertyId: PROPERTY }]);
    await expect(createTransactionAction(null, form())).rejects.toThrow("REDIRECT /movimientos");
    expect(writes).toHaveBeenCalledWith("insert");
  });
});
