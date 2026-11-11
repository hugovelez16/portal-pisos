import { describe, expect, it } from "vitest";
import {
  canCreateLease,
  canModifyLease,
  effectiveEndDate,
  hasDuplicates,
  isCurrentOrFuture,
  isLeaseActive,
  parseDepositToCents,
  validateLeaseDates,
} from "./lease";

const TODAY = "2026-11-11";

describe("fechas del contrato", () => {
  // R-ALQ-11
  it("endDate es obligatoria y posterior a startDate", () => {
    expect(validateLeaseDates({ startDate: "2026-01-01", endDate: "2027-01-01", terminationDate: null })).toBeNull();
    expect(validateLeaseDates({ startDate: "2026-01-01", endDate: "2026-01-01", terminationDate: null })).toBe("end-not-after-start");
    expect(validateLeaseDates({ startDate: "2026-01-01", endDate: "2025-12-31", terminationDate: null })).toBe("end-not-after-start");
  });
  // R-ALQ-31
  it("terminationDate esta entre inicio y fin, ambos incluidos", () => {
    const base = { startDate: "2026-01-01", endDate: "2027-01-01" };
    expect(validateLeaseDates({ ...base, terminationDate: "2026-01-01" })).toBeNull();
    expect(validateLeaseDates({ ...base, terminationDate: "2027-01-01" })).toBeNull();
    expect(validateLeaseDates({ ...base, terminationDate: "2025-12-31" })).toBe("termination-out-of-range");
    expect(validateLeaseDates({ ...base, terminationDate: "2027-01-02" })).toBe("termination-out-of-range");
  });
  it("la fecha de fin efectiva es la rescision si existe", () => {
    expect(effectiveEndDate({ endDate: "2027-01-01", terminationDate: "2026-06-01" })).toBe("2026-06-01");
    expect(effectiveEndDate({ endDate: "2027-01-01", terminationDate: null })).toBe("2027-01-01");
  });
});

describe("vigencia", () => {
  // R-ALQ-13
  it("hoy igual a endDate: vigente", () => {
    expect(isLeaseActive({ startDate: "2026-01-01", endDate: TODAY, terminationDate: null }, TODAY)).toBe(true);
    expect(isLeaseActive({ startDate: TODAY, endDate: "2027-01-01", terminationDate: null }, TODAY)).toBe(true);
  });
  it("rescindido ayer con endDate dentro de un año: no vigente", () => {
    expect(isLeaseActive({ startDate: "2026-01-01", endDate: "2027-11-11", terminationDate: "2026-11-10" }, TODAY)).toBe(false);
  });
  // R-ALQ-14
  it("empieza el mes que viene: no vigente pero si futuro", () => {
    const lease = { startDate: "2026-12-11", endDate: "2027-12-11", terminationDate: null };
    expect(isLeaseActive(lease, TODAY)).toBe(false);
    expect(isCurrentOrFuture(lease, TODAY)).toBe(true);
  });
  // R-INM-24
  it("un contrato ya terminado no bloquea", () => {
    expect(isCurrentOrFuture({ startDate: "2025-01-01", endDate: "2026-11-10", terminationDate: null }, TODAY)).toBe(false);
    expect(isCurrentOrFuture({ startDate: "2026-01-01", endDate: "2027-01-01", terminationDate: "2026-11-10" }, TODAY)).toBe(false);
  });
});

describe("fianza", () => {
  // R-ALQ-34
  it("mayor que 0 con 2 decimales como maximo", () => {
    expect(parseDepositToCents("1200")).toBe(120000);
    expect(parseDepositToCents("1.200,5")).toBeNull();
    expect(parseDepositToCents("0")).toBeNull();
    expect(parseDepositToCents("10,555")).toBeNull();
  });
});

describe("suministros repercutidos", () => {
  // R-ALQ-19
  it("detecta repetidos", () => {
    expect(hasDuplicates(["water", "water"])).toBe(true);
    expect(hasDuplicates(["water", "gas"])).toBe(false);
  });
});

describe("inmueble archivado", () => {
  // R-ALQ-15
  it("no admite contratos nuevos", () => {
    expect(canCreateLease({ archivedAt: new Date() })).toBe(false);
    expect(canCreateLease({ archivedAt: null })).toBe(true);
  });
  // R-ALQ-16
  it("sus contratos son de solo lectura", () => {
    expect(canModifyLease({ archivedAt: new Date() })).toBe(false);
    expect(canModifyLease({ archivedAt: null })).toBe(true);
  });
});
