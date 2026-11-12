import { describe, expect, it } from "vitest";
import { parseLeaseForm } from "./schema";

const IDS = { propertyId: "11111111-1111-4111-8111-111111111111", tenantId: "22222222-2222-4222-8222-222222222222" };

function form(values: Record<string, string>, types: string[] = []): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries({ ...IDS, startDate: "2026-01-01", endDate: "2027-01-01", baseRent: "700", ...values })) {
    data.set(key, value);
  }
  for (const type of types) data.append("passThroughServiceTypes", type);
  return data;
}

describe("parseLeaseForm", () => {
  it("acepta un contrato correcto y pasa la renta a centimos", () => {
    const result = parseLeaseForm(form({ baseRent: "700,5", deposit: "1400" }, ["water", "gas"]));
    expect(result.ok && result.data.baseRentCents).toBe(70050);
    expect(result.ok && result.data.depositCents).toBe(140000);
    expect(result.ok && result.data.passThroughServiceTypes).toEqual(["water", "gas"]);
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
    expect(parseLeaseForm(form({ signedContractUrl: "file:///C:/contrato.pdf" })).ok).toBe(false);
  });
});
