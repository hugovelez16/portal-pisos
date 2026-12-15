import { describe, expect, it } from "vitest";
import { parseServiceContractForm } from "./schema";

const TENANT = "22222222-2222-4222-8222-222222222222";
const CONTACT = "33333333-3333-4333-8333-333333333333";

function form(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries({ serviceType: "electricity", provider: "Iberdrola", holder: "owner", ...values })) {
    data.set(key, value);
  }
  return data;
}

describe("parseServiceContractForm", () => {
  it("acepta un contrato minimo", () => {
    const result = parseServiceContractForm(form({}));
    expect(result.ok && result.data.provider).toBe("Iberdrola");
  });
  // R-SRV-02
  it("descarta owner_id y propertyId", () => {
    const result = parseServiceContractForm(form({ owner_id: "otro", propertyId: "x" }));
    expect(result.ok && Object.keys(result.data)).not.toContain("owner_id");
    expect(result.ok && Object.keys(result.data)).not.toContain("propertyId");
  });
  // R-SRV-07
  it("rechaza un serviceType desconocido", () => {
    expect(parseServiceContractForm(form({ serviceType: "phone" })).ok).toBe(false);
  });
  // R-SRV-07
  it("acepta propertyTax como serviceType", () => {
    const result = parseServiceContractForm(form({ serviceType: "propertyTax" }));
    expect(result.ok && result.data.serviceType).toBe("propertyTax");
  });
  // R-SRV-08
  it("rechaza un holder vacio o desconocido", () => {
    expect(parseServiceContractForm(form({ holder: "" })).ok).toBe(false);
    expect(parseServiceContractForm(form({ holder: "landlord" })).ok).toBe(false);
  });
  // R-SRV-09, R-SRV-23
  it("recorta el proveedor y lo exige", () => {
    const result = parseServiceContractForm(form({ provider: "  Iberdrola  " }));
    expect(result.ok && result.data.provider).toBe("Iberdrola");
    expect(parseServiceContractForm(form({ provider: "   " })).ok).toBe(false);
  });
  // R-SRV-09
  it("un opcional con solo espacios queda sin valor", () => {
    const result = parseServiceContractForm(form({ contractNumber: "  ", notes: " " }));
    expect(result.ok && result.data.contractNumber).toBeNull();
    expect(result.ok && result.data.notes).toBeNull();
  });
  // R-SRV-24
  it("contactId es opcional y debe ser un identificador", () => {
    const ok = parseServiceContractForm(form({ contactId: CONTACT }));
    expect(ok.ok && ok.data.contactId).toBe(CONTACT);
    expect(parseServiceContractForm(form({ contactId: "x" })).ok).toBe(false);
  });
  // R-SRV-25
  it("tenant exige tenantId y owner no lo admite", () => {
    expect(parseServiceContractForm(form({ holder: "tenant" })).ok).toBe(false);
    expect(parseServiceContractForm(form({ holder: "tenant", tenantId: TENANT })).ok).toBe(true);
    expect(parseServiceContractForm(form({ holder: "owner", tenantId: TENANT })).ok).toBe(false);
  });
  // R-SRV-26
  it("other exige holderName y owner no lo admite", () => {
    expect(parseServiceContractForm(form({ holder: "other" })).ok).toBe(false);
    expect(parseServiceContractForm(form({ holder: "other", holderName: "Ana" })).ok).toBe(true);
    expect(parseServiceContractForm(form({ holder: "owner", holderName: "Ana" })).ok).toBe(false);
  });
  // R-SRV-11
  it("referenceAmount mayor que 0 con 2 decimales como mucho, a centimos", () => {
    const ok = parseServiceContractForm(form({ referenceAmount: "52,5" }));
    expect(ok.ok && ok.data.referenceAmountCents).toBe(5250);
    for (const bad of ["0", "-10", "12.345"]) {
      expect(parseServiceContractForm(form({ referenceAmount: bad })).ok).toBe(false);
    }
  });
  // R-SRV-27
  it("referenceAmount y periodicity son independientes", () => {
    expect(parseServiceContractForm(form({ referenceAmount: "10" })).ok).toBe(true);
    expect(parseServiceContractForm(form({ periodicity: "annual" })).ok).toBe(true);
  });
  // R-SRV-12
  it("rechaza una periodicity desconocida", () => {
    expect(parseServiceContractForm(form({ periodicity: "weekly" })).ok).toBe(false);
  });
  // R-SRV-13
  it("los enlaces solo admiten http o https", () => {
    const links = (url: string) => JSON.stringify([{ name: "Poliza", url }]);
    expect(parseServiceContractForm(form({ links: links("https://x.test/a.pdf") })).ok).toBe(true);
    expect(parseServiceContractForm(form({ links: links("javascript:alert(1)") })).ok).toBe(false);
  });
  // R-SRV-15
  it("endDate no es anterior a startDate", () => {
    expect(parseServiceContractForm(form({ startDate: "2026-01-01", endDate: "2026-01-01" })).ok).toBe(true);
    expect(parseServiceContractForm(form({ startDate: "2026-01-01", endDate: "2025-12-31" })).ok).toBe(false);
  });
  it("rechaza fechas que no existen", () => {
    expect(parseServiceContractForm(form({ startDate: "2026-02-30" })).ok).toBe(false);
  });
});
