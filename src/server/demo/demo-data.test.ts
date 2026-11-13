import { describe, expect, it } from "vitest";
import { SERVICE_TYPES, validateLeaseDates } from "@/domain/lease";
import { BASE_CATEGORIES } from "@/domain/category";
import { BASE_CONTACT_ROLES } from "@/domain/contact-role";
import { validateContactData } from "@/domain/contact";
import { isValidCadastralReference, isValidPostalCode } from "@/domain/property";
import { validateCollectionLines, collectionTotal, RENT_CATEGORY_CODE } from "@/domain/rent-collection";
import { validateHolder, validateServiceContractDates } from "@/domain/service-contract";
import { isValidEmail, isValidPhone, normalizeIdDocument } from "@/domain/tenant";
import { isValidDayOfMonth, pendingDates, startDateMatchesDay, validateLeaseTemplate } from "@/domain/recurring";
import { buildDemoData } from "./demo-data";

const TODAY = "2026-11-12";
const data = buildDemoData(TODAY);

describe("buildDemoData", () => {
  it("es determinista para una misma fecha", () => {
    expect(buildDemoData(TODAY)).toEqual(data);
  });

  it("crea 4 inmuebles con codigo postal y referencia catastral validos y unica (R-INM-17, R-INM-19, R-INM-20)", () => {
    expect(data.properties).toHaveLength(4);
    for (const property of data.properties) {
      expect(isValidPostalCode(property.postalCode)).toBe(true);
      expect(isValidCadastralReference(property.cadastralReference)).toBe(true);
    }
    expect(new Set(data.properties.map((p) => p.cadastralReference)).size).toBe(4);
  });

  it("los inquilinos tienen documento con letra de control valida y contacto valido (R-ALQ-24 a R-ALQ-27)", () => {
    for (const tenant of data.tenants) {
      expect(normalizeIdDocument(tenant.idType, tenant.idNumber)).toEqual({ ok: true, value: tenant.idNumber });
      expect(isValidPhone(tenant.phone)).toBe(true);
      expect(isValidEmail(tenant.email)).toBe(true);
    }
  });

  it("los contactos cumplen R-CON-21 y R-CON-22, con rol base y vinculos a inmuebles existentes", () => {
    const roles = new Set(BASE_CONTACT_ROLES.map((r) => r.code));
    const properties = new Set(data.properties.map((p) => p.key));
    for (const contact of data.contacts) {
      expect(validateContactData(contact).ok).toBe(true);
      expect(roles.has(contact.roleCode)).toBe(true);
      for (const key of contact.propertyKeys) expect(properties.has(key)).toBe(true);
    }
  });

  it("los contratos de servicio cumplen R-SRV-15, R-SRV-25 y R-SRV-26 e incluyen historico", () => {
    const tenants = new Set(data.tenants.map((t) => t.key));
    for (const contract of data.serviceContracts) {
      expect(SERVICE_TYPES).toContain(contract.serviceType);
      expect(
        validateHolder({
          holder: contract.holder,
          tenantId: contract.tenantKey,
          holderName: contract.holderName,
        }),
      ).toBeNull();
      if (contract.tenantKey) expect(tenants.has(contract.tenantKey)).toBe(true);
      expect(validateServiceContractDates(contract)).toBeNull();
    }
    expect(data.serviceContracts.some((c) => c.endDate !== null && c.endDate < TODAY)).toBe(true);
  });

  it("los contratos de alquiler cumplen R-ALQ-11 y R-ALQ-31 y estan vigentes hoy", () => {
    for (const lease of data.leases) {
      expect(validateLeaseDates(lease)).toBeNull();
      expect(lease.startDate <= TODAY && TODAY <= lease.endDate).toBe(true);
    }
  });

  it("los cobros cumplen R-MOV-16, R-MOV-17, R-MOV-18 y R-MOV-35, y su gasto de origen es del mismo inmueble (R-MOV-19)", () => {
    const byKey = new Map(data.transactions.map((tx) => [tx.key, tx]));
    const leases = new Map(data.leases.map((l) => [l.key, l]));
    const cobros = data.transactions.filter((tx) => tx.leaseKey !== null);
    expect(cobros.length).toBeGreaterThanOrEqual(30);
    for (const cobro of cobros) {
      const lease = leases.get(cobro.leaseKey!)!;
      expect(cobro.kind).toBe("income");
      expect(cobro.categoryCode).toBe(RENT_CATEGORY_CODE);
      expect(cobro.propertyKey).toBe(lease.propertyKey);
      expect(
        validateCollectionLines(
          cobro.lines.map((line) => ({ ...line, sourceExpenseId: line.sourceKey })),
          lease.passThroughServiceTypes,
        ),
      ).toBeNull();
      expect(collectionTotal(cobro.lines)).toBe(cobro.amountCents);
      for (const line of cobro.lines) {
        if (line.sourceKey === null) continue;
        const source = byKey.get(line.sourceKey)!;
        expect(source.kind).toBe("expense");
        expect(source.propertyKey).toBe(cobro.propertyKey);
      }
    }
  });

  it("los movimientos cumplen R-MOV-05 a R-MOV-09 y cubren 12 meses sin fechas futuras", () => {
    const categories = new Map(BASE_CATEGORIES.map((c) => [c.code, c.kind]));
    const properties = new Set(data.properties.map((p) => p.key));
    const contracts = new Map(data.serviceContracts.map((c) => [c.key, c.propertyKey]));
    for (const tx of data.transactions) {
      expect(Number.isInteger(tx.amountCents) && tx.amountCents > 0).toBe(true);
      expect(tx.date <= TODAY).toBe(true);
      expect(properties.has(tx.propertyKey)).toBe(true);
      expect(categories.get(tx.categoryCode)).toBe(tx.kind);
      expect(tx.leaseKey !== null && tx.serviceContractKey !== null).toBe(false);
      if (tx.serviceContractKey) expect(contracts.get(tx.serviceContractKey)).toBe(tx.propertyKey);
    }
    const months = new Set(data.transactions.map((tx) => tx.date.slice(0, 7)));
    expect(months.size).toBe(12);
    expect(new Set(data.transactions.map((tx) => tx.key)).size).toBe(data.transactions.length);
  });
  it("las plantillas recurrentes cumplen R-REC-06 a R-REC-12 y dejan pendientes hoy sin apunte previo (R-REC-17, R-REC-19)", () => {
    const categories = new Map(BASE_CATEGORIES.map((c) => [c.code, c.kind]));
    const contracts = new Map(data.serviceContracts.map((c) => [c.key, c]));
    const leases = new Map(data.leases.map((l) => [l.key, l]));
    expect(data.recurringTemplates.length).toBeGreaterThanOrEqual(2);
    let pending = 0;
    for (const template of data.recurringTemplates) {
      expect(categories.get(template.categoryCode)).toBe(template.kind);
      expect(isValidDayOfMonth(template.dayOfMonth)).toBe(true);
      expect(startDateMatchesDay(template.startDate, template.dayOfMonth)).toBe(true);
      expect(template.serviceContractKey !== null && template.leaseKey !== null).toBe(false);
      const contract = template.serviceContractKey ? contracts.get(template.serviceContractKey)! : null;
      if (contract) expect(contract.propertyKey).toBe(template.propertyKey);
      const lease = template.leaseKey ? leases.get(template.leaseKey)! : null;
      if (lease) {
        expect(lease.propertyKey).toBe(template.propertyKey);
        expect(validateLeaseTemplate(template)).toBeNull();
      } else {
        expect(Number.isInteger(template.amountCents) && template.amountCents! > 0).toBe(true);
      }
      const dates = pendingDates(
        {
          ...template,
          endDate: null,
          paused: false,
          propertyArchived: false,
          serviceContractEndDate: contract?.endDate ?? null,
          lease,
        },
        TODAY,
      );
      pending += dates.length;
      for (const date of dates) {
        const done = data.transactions.some(
          (tx) => tx.propertyKey === template.propertyKey && tx.categoryCode === template.categoryCode && tx.date === date,
        );
        expect(done).toBe(false);
      }
    }
    expect(pending).toBeGreaterThanOrEqual(2);
  });
});
