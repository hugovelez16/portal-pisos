import { beforeEach, describe, expect, it, vi } from "vitest";

const writes = vi.fn();
const selectResults: unknown[][] = [];
const findOwnedProperty = vi.fn();
const findTransaction = vi.fn();
const claimOccurrence = vi.fn();

function chain(result: () => unknown) {
  const node: Record<string, unknown> = {};
  for (const name of ["from", "where", "limit", "values", "set"]) node[name] = () => node;
  node.then = (resolve: (value: unknown) => unknown) => Promise.resolve(result()).then(resolve);
  return node;
}

vi.mock("@/server/auth/authorization", () => ({ requireUser: async () => ({ id: "actor", role: "user" }) }));
const db = {
  select: () => chain(() => selectResults.shift() ?? []),
  insert: () => chain(() => writes("insert")),
  update: () => chain(() => writes("update")),
  transaction: (fn: (tx: unknown) => unknown) => fn(db),
};
vi.mock("@/server/db/client", () => ({ getDb: () => db }));
vi.mock("@/features/recurring/state", () => ({ claimOccurrence: (...args: unknown[]) => claimOccurrence(...args) }));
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

describe("vincular un movimiento a un contrato de alquiler al crearlo", () => {
  const LEASE = "88888888-8888-4888-8888-888888888888";
  const incomeCategory = { id: CATEGORY, kind: "income", archivedAt: null };
  function leaseForm(extra: Record<string, string> = {}): FormData {
    const data = new FormData();
    const values = { propertyId: PROPERTY, kind: "income", date: "2026-11-01", amount: "10", categoryId: CATEGORY, notes: "Nota", leaseId: LEASE, ...extra };
    for (const [key, value] of Object.entries(values)) data.set(key, value);
    return data;
  }

  // R-MOV-44: abre el cobro con contrato, inmueble, fecha y notas; no crea un ingreso sin lineas (R-MOV-15).
  it("abre el cobro del contrato sin crear el ingreso", async () => {
    selectResults.push([incomeCategory], [{ propertyId: PROPERTY }]);
    await expect(createTransactionAction(null, leaseForm())).rejects.toThrow(
      `REDIRECT /inmuebles/${PROPERTY}/alquiler/${LEASE}/cobro/nuevo?fecha=2026-11-01&notas=Nota`,
    );
    expect(writes).not.toHaveBeenCalled();
  });
  // R-MOV-03: un contrato de otro usuario se trata como inexistente.
  it("rechaza un contrato de alquiler ajeno o inexistente", async () => {
    selectResults.push([incomeCategory], []);
    const result = await createTransactionAction(null, leaseForm());
    expect(result?.message).toBe("Ese contrato de alquiler no existe");
    expect(writes).not.toHaveBeenCalled();
  });
  // R-MOV-10
  it("rechaza un contrato de alquiler de otro inmueble", async () => {
    selectResults.push([incomeCategory], [{ propertyId: "99999999-9999-4999-8999-999999999999" }]);
    const result = await createTransactionAction(null, leaseForm());
    expect(result?.message).toBe("El contrato de alquiler es de otro inmueble");
    expect(writes).not.toHaveBeenCalled();
  });
  // R-MOV-44: con un gasto no se ofrece ni se acepta un contrato de alquiler.
  it("rechaza un contrato de alquiler en un gasto", async () => {
    selectResults.push([category]);
    const result = await createTransactionAction(null, leaseForm({ kind: "expense" }));
    expect(result?.message).toBe("Un gasto no se puede vincular a un contrato de alquiler");
    expect(writes).not.toHaveBeenCalled();
  });
  // R-MOV-09: nunca los dos contratos a la vez.
  it("rechaza serviceContractId junto con leaseId", async () => {
    selectResults.push([incomeCategory], [{ propertyId: PROPERTY }]);
    const result = await createTransactionAction(null, leaseForm({ serviceContractId: CONTRACT }));
    expect(result?.message).toBe("Un movimiento no puede enlazar un contrato de servicio y uno de alquiler");
    expect(writes).not.toHaveBeenCalled();
  });
  it("rechaza un leaseId que no es un identificador", async () => {
    selectResults.push([incomeCategory]);
    const result = await createTransactionAction(null, leaseForm({ leaseId: "no-es-uuid" }));
    expect(result?.message).toBe("Ese contrato de alquiler no existe");
    expect(writes).not.toHaveBeenCalled();
  });
  // R-MOV-43: con un contrato de servicio el movimiento se crea como siempre.
  it("sin leaseId crea el movimiento enlazado al contrato de servicio", async () => {
    selectResults.push([category], [{ propertyId: PROPERTY }]);
    await expect(createTransactionAction(null, form())).rejects.toThrow("REDIRECT /movimientos");
    expect(writes).toHaveBeenCalledWith("insert");
  });
});

describe("confirmar una plantilla recurrente", () => {
  const TEMPLATE = "77777777-7777-4777-8777-777777777777";
  function confirmForm(): FormData {
    const data = new FormData();
    const values = { propertyId: PROPERTY, kind: "expense", date: "2026-11-01", amount: "61", categoryId: CATEGORY };
    for (const [key, value] of Object.entries(values)) data.set(key, value);
    data.set("recurringTemplateId", TEMPLATE);
    data.set("recurringDate", "2026-11-01");
    return data;
  }

  // R-REC-21, R-REC-22: el alta y el avance de nextDate van juntos.
  it("crea el movimiento con lo editado y reclama la ocurrencia", async () => {
    selectResults.push([category]);
    claimOccurrence.mockResolvedValue({ ok: true, template: { id: TEMPLATE, leaseId: null } });
    await expect(createTransactionAction(null, confirmForm())).rejects.toThrow("REDIRECT /movimientos");
    expect(claimOccurrence).toHaveBeenCalledWith(db, "actor", { templateId: TEMPLATE, date: "2026-11-01" }, expect.any(String));
    expect(writes).toHaveBeenCalledWith("insert");
  });
  // R-REC-22: confirmada en otra pestaña, no se crea nada.
  it("no crea nada si la ocurrencia ya no esta pendiente", async () => {
    selectResults.push([category]);
    claimOccurrence.mockResolvedValue({ ok: false, message: "Esa ocurrencia ya no está pendiente" });
    const result = await createTransactionAction(null, confirmForm());
    expect(result?.message).toBe("Esa ocurrencia ya no está pendiente");
    expect(writes).not.toHaveBeenCalled();
  });
  // R-REC-24: la plantilla de alquiler se confirma como cobro.
  it("rechaza confirmar como movimiento suelto una plantilla de alquiler", async () => {
    selectResults.push([category]);
    claimOccurrence.mockResolvedValue({ ok: true, template: { id: TEMPLATE, leaseId: "x" } });
    const result = await createTransactionAction(null, confirmForm());
    expect(result?.message).toBe("Esta plantilla se confirma como cobro de alquiler");
    expect(writes).not.toHaveBeenCalledWith("insert");
  });
});

describe("enlaces con nombre de un movimiento", () => {
  const withLinks = () => {
    const data = form();
    data.set("links", JSON.stringify([{ name: "Parte", url: "https://example.com/a" }]));
    return data;
  };

  // R-ENL-05, R-MOV-04: un movimiento de otro usuario no se encuentra, tampoco para cambiar sus enlaces.
  it("no modifica los enlaces de un movimiento de otro usuario", async () => {
    findTransaction.mockResolvedValue(null);
    const result = await updateTransactionAction("ajeno", null, withLinks());
    expect(result?.message).toBe("El movimiento no existe");
    expect(writes).not.toHaveBeenCalled();
  });
  // R-ENL-01, R-ENL-03: una lista invalida no escribe nada.
  it("rechaza enlaces invalidos sin escribir", async () => {
    const data = form();
    data.set("links", JSON.stringify([{ name: "x", url: "javascript:alert(1)" }]));
    const result = await createTransactionAction(null, data);
    expect(result?.fieldErrors?.links).toMatch(/Enlace 1/);
    expect(writes).not.toHaveBeenCalled();
  });
});
