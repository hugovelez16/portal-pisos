import { describe, expect, it } from "vitest";
import { parseLeaseForm } from "./schema";

const IDS = { propertyId: "11111111-1111-4111-8111-111111111111" };
const T1 = "22222222-2222-4222-8222-222222222222";
const T2 = "33333333-3333-4333-8333-333333333333";

function form(values: Record<string, string>, types: string[] = [], tenantIds: string[] = [T1]): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries({ ...IDS, startDate: "2026-01-01", endDate: "2027-01-01", baseRent: "700", ...values })) {
    data.set(key, value);
  }
  for (const type of types) data.append("passThroughServiceTypes", type);
  for (const id of tenantIds) data.append("tenantIds", id);
  return data;
}

describe("parseLeaseForm: inquilinos", () => {
  // R-ALQ-17
  it("acepta uno o varios inquilinos cotitulares", () => {
    const one = parseLeaseForm(form({}, [], [T1]));
    expect(one.ok && one.data.tenantIds).toEqual([T1]);
    const two = parseLeaseForm(form({}, [], [T1, T2]));
    expect(two.ok && two.data.tenantIds).toEqual([T1, T2]);
  });
  // R-ALQ-17
  it("rechaza un contrato sin inquilinos", () => {
    const result = parseLeaseForm(form({}, [], []));
    expect(!result.ok && result.fieldErrors.tenantIds).toBe("Elige al menos un inquilino");
  });
  // R-ALQ-17
  it("rechaza inquilinos repetidos", () => {
    const result = parseLeaseForm(form({}, [], [T1, T1]));
    expect(!result.ok && result.fieldErrors.tenantIds).toBe("Un inquilino no puede estar repetido");
  });
  // R-ALQ-17
  it("rechaza un identificador que no es uuid", () => {
    expect(parseLeaseForm(form({}, [], ["abc"])).ok).toBe(false);
  });
});

describe("parseLeaseForm", () => {
  it("acepta un contrato correcto y pasa la renta a centimos", () => {
    const result = parseLeaseForm(form({ baseRent: "700,5", deposit: "1400" }, ["water", "gas"]));
    expect(result.ok && result.data.baseRentCents).toBe(70050);
    expect(result.ok && result.data.depositCents).toBe(140000);
    expect(result.ok && result.data.passThroughServiceTypes).toEqual(["water", "gas"]);
  });
  // R-ALQ-19
  it("acepta propertyTax entre los suministros repercutidos y rechaza uno desconocido", () => {
    const ok = parseLeaseForm(form({}, ["propertyTax", "water"]));
    expect(ok.ok && ok.data.passThroughServiceTypes).toEqual(["propertyTax", "water"]);
    expect(parseLeaseForm(form({}, ["phone"])).ok).toBe(false);
  });
  // R-ALQ-02
  it("descarta owner_id", () => {
    const result = parseLeaseForm(form({ owner_id: "otro" }));
    expect(result.ok && Object.keys(result.data)).not.toContain("owner_id");
  });
  // R-ALQ-11
  it("rechaza endDate vacia, igual o anterior al inicio", () => {
    expect(parseLeaseForm(form({ endDate: "" })).ok).toBe(false);
    expect(parseLeaseForm(form({ endDate: "2026-01-01" })).ok).toBe(false);
  });
  // R-ALQ-12
  it("rechaza renta 0 o negativa", () => {
    expect(parseLeaseForm(form({ baseRent: "0" })).ok).toBe(false);
    expect(parseLeaseForm(form({ baseRent: "-500" })).ok).toBe(false);
  });
  // R-ALQ-31
  it("rechaza rescision fuera del rango y acepta los extremos", () => {
    expect(parseLeaseForm(form({ terminationDate: "2027-01-02" })).ok).toBe(false);
    expect(parseLeaseForm(form({ terminationDate: "2027-01-01" })).ok).toBe(true);
    expect(parseLeaseForm(form({ terminationDate: "2026-01-01" })).ok).toBe(true);
  });
  // R-ALQ-34
  it("rechaza fianza con 3 decimales o 0", () => {
    expect(parseLeaseForm(form({ deposit: "10,555" })).ok).toBe(false);
    expect(parseLeaseForm(form({ deposit: "0" })).ok).toBe(false);
  });
  // R-ALQ-19
  it("rechaza suministros repetidos o desconocidos", () => {
    expect(parseLeaseForm(form({}, ["water", "water"])).ok).toBe(false);
    expect(parseLeaseForm(form({}, ["rocket"])).ok).toBe(false);
  });
  // R-ALQ-07
  it("rechaza una URL que no sea http(s)", () => {
    expect(parseLeaseForm(form({ links: JSON.stringify([{ name: "Contrato", url: "file:///C:/contrato.pdf" }]) })).ok).toBe(false);
  });
});
