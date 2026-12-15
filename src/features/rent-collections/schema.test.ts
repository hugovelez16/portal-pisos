import { describe, expect, it } from "vitest";
import { parseCollectionForm } from "./schema";

function form(entries: Record<string, string | string[]>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(entries)) {
    for (const item of Array.isArray(value) ? value : [value]) data.append(key, item);
  }
  return data;
}

const valid = {
  date: "2026-11-01",
  baseAmount: "700,00",
  lineServiceType: ["electricity", "water"],
  lineSourceExpenseId: ["", "7d5f2a52-8a3f-4c53-9c64-0c3f2d6b9a10"],
  lineAmount: ["45,00", "18"],
};

describe("formulario de cobro", () => {
  it("convierte importes a centimos y vacios a null", () => {
    const result = parseCollectionForm(form(valid));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.baseAmountCents).toBe(70000);
    expect(result.data.lines).toEqual([
      { serviceType: "electricity", sourceExpenseId: null, amountCents: 4500 },
      { serviceType: "water", sourceExpenseId: "7d5f2a52-8a3f-4c53-9c64-0c3f2d6b9a10", amountCents: 1800 },
    ]);
    expect(result.data.links).toEqual([]);
    expect(result.data.notes).toBeNull();
  });

  // R-ALQ-19
  it("acepta propertyTax como suministro de una linea y rechaza uno desconocido", () => {
    const ok = parseCollectionForm(form({ ...valid, lineServiceType: ["propertyTax", "water"] }));
    expect(ok.ok && ok.data.lines[0]?.serviceType).toBe("propertyTax");
    expect(parseCollectionForm(form({ ...valid, lineServiceType: ["phone", "water"] })).ok).toBe(false);
  });

  // R-MOV-07
  it("rechaza importes de 0, negativos o con mas de 2 decimales", () => {
    for (const bad of ["0", "-50", "10.555", "", "abc"]) {
      const base = parseCollectionForm(form({ ...valid, baseAmount: bad }));
      expect(base.ok, `base ${bad}`).toBe(false);
      const line = parseCollectionForm(form({ ...valid, lineAmount: [bad, "18"] }));
      expect(line.ok, `linea ${bad}`).toBe(false);
      if (!line.ok) expect(line.fieldErrors["line.0.amount"]).toBeDefined();
    }
  });

  // R-MOV-17
  it("una linea repercutida sin tipo de servicio se rechaza", () => {
    const result = parseCollectionForm(form({ ...valid, lineServiceType: ["", "water"] }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors["line.0.serviceType"]).toBeDefined();
  });

  // R-MOV-05, R-MOV-12
  it("valida fecha y justificante", () => {
    const date = parseCollectionForm(form({ ...valid, date: "2026-02-30" }));
    expect(date.ok).toBe(false);
    if (!date.ok) expect(date.fieldErrors.date).toBeDefined();
    const url = parseCollectionForm(form({ ...valid, links: JSON.stringify([{ name: "x", url: "javascript:alert(1)" }]) }));
    expect(url.ok).toBe(false);
    if (!url.ok) expect(url.fieldErrors.links).toBeDefined();
  });

  // R-MOV-01, R-MOV-03
  it("ignora owner_id, leaseId, propertyId y categoryId que lleguen del cliente", () => {
    const result = parseCollectionForm(form({ ...valid, owner_id: "otro", leaseId: "x", propertyId: "y", categoryId: "z" }));
    expect(result.ok).toBe(true);
    if (result.ok) expect(Object.keys(result.data).sort()).toEqual(["baseAmountCents", "date", "lines", "links", "notes"]);
  });

  it("un cobro sin lineas repercutidas es valido (solo renta base)", () => {
    const result = parseCollectionForm(form({ date: "2026-11-01", baseAmount: "700" }));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.lines).toEqual([]);
  });

  it("un id de factura que no es uuid se rechaza", () => {
    const result = parseCollectionForm(form({ ...valid, lineSourceExpenseId: ["", "no-uuid"] }));
    expect(result.ok).toBe(false);
  });
});
