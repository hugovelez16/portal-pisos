import { describe, expect, it } from "vitest";
import {
  HOLDERS,
  PERIODICITIES,
  canCreateServiceContract,
  canDeleteServiceContract,
  canModifyServiceContract,
  isServiceContractActive,
  validateContractLink,
  validateHolder,
  validateServiceContractDates,
} from "./service-contract";

const TODAY = "2026-11-12";
const OPEN = { archivedAt: null };
const ARCHIVED = { archivedAt: new Date() };

describe("titular", () => {
  // R-SRV-08
  it("holder admite owner, tenant y other", () => {
    expect([...HOLDERS]).toEqual(["owner", "tenant", "other"]);
  });
  // R-SRV-25
  it("tenant exige tenantId y no admite holderName", () => {
    expect(validateHolder({ holder: "tenant", tenantId: "t", holderName: null })).toBeNull();
    expect(validateHolder({ holder: "tenant", tenantId: null, holderName: null })).toBe("tenant-required");
  });
  // R-SRV-26
  it("other exige holderName y no admite tenantId", () => {
    expect(validateHolder({ holder: "other", tenantId: null, holderName: "Ana" })).toBeNull();
    expect(validateHolder({ holder: "other", tenantId: null, holderName: null })).toBe("holder-name-required");
  });
  // R-SRV-25, R-SRV-26
  it("owner no admite tenantId ni holderName", () => {
    expect(validateHolder({ holder: "owner", tenantId: null, holderName: null })).toBeNull();
    expect(validateHolder({ holder: "owner", tenantId: "t", holderName: null })).toBe("tenant-not-allowed");
    expect(validateHolder({ holder: "owner", tenantId: null, holderName: "Ana" })).toBe("holder-name-not-allowed");
    expect(validateHolder({ holder: "tenant", tenantId: "t", holderName: "Ana" })).toBe("holder-name-not-allowed");
    expect(validateHolder({ holder: "other", tenantId: "t", holderName: "Ana" })).toBe("tenant-not-allowed");
  });
});

describe("periodicidad", () => {
  // R-SRV-12
  it("admite cinco valores", () => {
    expect([...PERIODICITIES]).toEqual(["monthly", "bimonthly", "quarterly", "semiannual", "annual"]);
  });
});

describe("fechas", () => {
  // R-SRV-15
  it("endDate es igual o posterior a startDate si hay las dos", () => {
    expect(validateServiceContractDates({ startDate: "2026-01-01", endDate: "2026-01-01" })).toBeNull();
    expect(validateServiceContractDates({ startDate: "2026-01-01", endDate: "2025-12-31" })).toBe("end-before-start");
    expect(validateServiceContractDates({ startDate: null, endDate: "2025-12-31" })).toBeNull();
    expect(validateServiceContractDates({ startDate: "2026-01-01", endDate: null })).toBeNull();
  });
  // R-SRV-16
  it("vigente sin endDate o con endDate hoy o posterior", () => {
    expect(isServiceContractActive({ endDate: null }, TODAY)).toBe(true);
    expect(isServiceContractActive({ endDate: TODAY }, TODAY)).toBe(true);
    expect(isServiceContractActive({ endDate: "2026-11-13" }, TODAY)).toBe(true);
    expect(isServiceContractActive({ endDate: "2026-11-11" }, TODAY)).toBe(false);
  });
});

describe("inmueble archivado y borrado", () => {
  // R-SRV-20
  it("no se crea un contrato en un inmueble archivado", () => {
    expect(canCreateServiceContract(OPEN)).toBe(true);
    expect(canCreateServiceContract(ARCHIVED)).toBe(false);
  });
  // R-SRV-31
  it("los contratos de un inmueble archivado son de solo lectura", () => {
    expect(canModifyServiceContract(OPEN)).toBe(true);
    expect(canModifyServiceContract(ARCHIVED)).toBe(false);
  });
  // R-SRV-32
  it("con movimientos enlazados no se borra", () => {
    expect(canDeleteServiceContract({ linkedTransactions: 1 })).toEqual({ ok: false, reason: "has-transactions" });
  });
  // R-SRV-33
  it("sin movimientos enlazados se borra", () => {
    expect(canDeleteServiceContract({ linkedTransactions: 0 })).toEqual({ ok: true });
  });
});

describe("enlace desde un movimiento", () => {
  const base = { propertyId: "p1", leaseId: null, serviceContractId: "s1", contractPropertyId: "p1" };
  it("acepta un contrato del mismo inmueble", () => {
    expect(validateContractLink(base)).toBeNull();
    expect(validateContractLink({ ...base, serviceContractId: null, contractPropertyId: null })).toBeNull();
  });
  // R-MOV-11
  it("el enlace no depende de que el contrato este dado de baja", () => {
    expect(validateContractLink({ ...base, contractPropertyId: "p1" })).toBeNull();
  });
  // R-MOV-09
  it("rechaza serviceContractId y leaseId a la vez", () => {
    expect(validateContractLink({ ...base, leaseId: "l1" })).toBe("both-contracts");
  });
  // R-MOV-10
  it("rechaza un contrato de otro inmueble", () => {
    expect(validateContractLink({ ...base, contractPropertyId: "p2" })).toBe("other-property");
  });
});
