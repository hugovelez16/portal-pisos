import { describe, expect, it } from "vitest";
import { parseOccurrenceFields, parseTemplateForm } from "./schema";

const PROPERTY = "11111111-1111-4111-8111-111111111111";
const CATEGORY = "44444444-4444-4444-8444-444444444444";
const CONTRACT = "55555555-5555-4555-8555-555555555555";
const LEASE = "66666666-6666-4666-8666-666666666666";

function form(overrides: Record<string, string> = {}): FormData {
  const data = new FormData();
  const values = {
    propertyId: PROPERTY,
    kind: "expense",
    categoryId: CATEGORY,
    amount: "60,50",
    periodicity: "monthly",
    dayOfMonth: "31",
    startDate: "2027-02-28",
    endDate: "",
    serviceContractId: "",
    leaseId: "",
    notes: "  ",
    ...overrides,
  };
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

describe("parseTemplateForm", () => {
  it("acepta una plantilla valida y normaliza importe y notas", () => {
    const parsed = parseTemplateForm(form({ ownerId: "otro" }));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    // R-REC-07, R-REC-13
    expect(parsed.data.amount).toBe(6050);
    expect(parsed.data.notes).toBeNull();
    // R-REC-01: el owner_id del cliente se descarta.
    expect(parsed.data).not.toHaveProperty("ownerId");
  });
  // R-REC-07
  it("rechaza importes no validos", () => {
    for (const amount of ["0", "-5", "10.555"]) {
      const parsed = parseTemplateForm(form({ amount }));
      expect(parsed.ok ? null : parsed.fieldErrors.amount).toBeTruthy();
    }
  });
  // R-REC-08
  it("rechaza una periodicidad fuera de R-SRV-12", () => {
    const parsed = parseTemplateForm(form({ periodicity: "weekly" }));
    expect(parsed.ok ? null : parsed.fieldErrors.periodicity).toBeTruthy();
  });
  // R-REC-09
  it("rechaza un dia fuera de 1 a 31 o una primera fecha en otro dia", () => {
    const outOfRange = parseTemplateForm(form({ dayOfMonth: "32" }));
    expect(outOfRange.ok ? null : outOfRange.fieldErrors.dayOfMonth).toBeTruthy();
    const mismatch = parseTemplateForm(form({ dayOfMonth: "15", startDate: "2027-02-10" }));
    expect(mismatch.ok ? null : mismatch.fieldErrors.startDate).toBe("La primera fecha debe caer en el día del mes elegido");
  });
  // R-REC-10
  it("rechaza una fecha de fin anterior a la primera", () => {
    const parsed = parseTemplateForm(form({ endDate: "2027-01-31" }));
    expect(parsed.ok ? null : parsed.fieldErrors.endDate).toBeTruthy();
  });
  // R-REC-11
  it("rechaza dos contratos enlazados a la vez", () => {
    const parsed = parseTemplateForm(form({ serviceContractId: CONTRACT, leaseId: LEASE }));
    expect(parsed.ok ? null : parsed.fieldErrors.serviceContractId).toBeTruthy();
  });
  // R-REC-12: el importe vacio se acepta aqui; la action lo exige salvo en alquiler.
  it("admite importe vacio", () => {
    const parsed = parseTemplateForm(form({ amount: "", leaseId: LEASE }));
    expect(parsed.ok && parsed.data.amount).toBeNull();
  });
});

describe("parseOccurrenceFields", () => {
  it("devuelve null si el formulario no viene de una plantilla", () => {
    expect(parseOccurrenceFields(new FormData())).toBeNull();
  });
  it("lee plantilla y fecha", () => {
    const data = new FormData();
    data.set("recurringTemplateId", LEASE);
    data.set("recurringDate", "2027-03-31");
    expect(parseOccurrenceFields(data)).toEqual({ templateId: LEASE, date: "2027-03-31" });
  });
  // R-REC-22: unos campos manipulados no reclaman ninguna plantilla.
  it("unos campos no validos no apuntan a ninguna plantilla", () => {
    const data = new FormData();
    data.set("recurringTemplateId", "x");
    data.set("recurringDate", "ayer");
    expect(parseOccurrenceFields(data)).toEqual({ templateId: "", date: "" });
  });
});
