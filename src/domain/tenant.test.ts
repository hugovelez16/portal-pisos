import { describe, expect, it } from "vitest";
import {
  canArchiveTenant,
  canBeLeaseHolder,
  canUnarchiveTenant,
  groupActiveLeasesByTenant,
  isValidEmail,
  isValidPhone,
  normalizeEmail,
  normalizeIdDocument,
} from "./tenant";

describe("normalizeIdDocument", () => {
  // R-ALQ-25
  it("DNI en mayusculas y sin guiones ni espacios", () => {
    expect(normalizeIdDocument("dni", "12345678-z")).toEqual({ ok: true, value: "12345678Z" });
  });
  it("rechaza DNI con letra de control mala", () => {
    expect(normalizeIdDocument("dni", "12345678A").ok).toBe(false);
  });
  it("rechaza DNI con formato malo", () => {
    expect(normalizeIdDocument("dni", "1234567Z").ok).toBe(false);
    expect(normalizeIdDocument("dni", "ABCDEFGHZ").ok).toBe(false);
  });
  it("NIE con X, Y y Z usando 0, 1 y 2", () => {
    expect(normalizeIdDocument("nie", "x 1234567 l")).toEqual({ ok: true, value: "X1234567L" });
    expect(normalizeIdDocument("nie", "Y1234567X")).toEqual({ ok: true, value: "Y1234567X" });
    expect(normalizeIdDocument("nie", "Z1234567R")).toEqual({ ok: true, value: "Z1234567R" });
  });
  it("rechaza NIE con letra de control mala o prefijo invalido", () => {
    expect(normalizeIdDocument("nie", "X1234567A").ok).toBe(false);
    expect(normalizeIdDocument("nie", "A1234567L").ok).toBe(false);
  });
  // R-ALQ-26
  it("pasaporte y otro son texto libre recortado", () => {
    expect(normalizeIdDocument("passport", " AB 123456 ")).toEqual({ ok: true, value: "AB 123456" });
    expect(normalizeIdDocument("other", "x-1")).toEqual({ ok: true, value: "x-1" });
  });
});

describe("telefono y email", () => {
  // R-ALQ-27 (R-CON-22)
  it("acepta telefono con + opcional y 9 a 15 digitos", () => {
    expect(isValidPhone("+34 600 123 456")).toBe(true);
    expect(isValidPhone("600123456")).toBe(true);
  });
  it("rechaza guiones, pocos digitos y + fuera de sitio", () => {
    expect(isValidPhone("600-123-456")).toBe(false);
    expect(isValidPhone("12345678")).toBe(false);
    expect(isValidPhone("34+600123456")).toBe(false);
    expect(isValidPhone("1234567890123456")).toBe(false);
  });
  // R-ALQ-27 (R-CON-09, R-CON-10)
  it("valida el email y lo guarda en minusculas", () => {
    expect(normalizeEmail("Ana@Ejemplo.ES")).toBe("ana@ejemplo.es");
    expect(isValidEmail("ana@ejemplo.es")).toBe(true);
    expect(isValidEmail("ana@ejemplo")).toBe(false);
    expect(isValidEmail("ana ejemplo@x.es")).toBe(false);
    expect(isValidEmail("a@@x.es")).toBe(false);
  });
});

describe("archivado", () => {
  // R-ALQ-28
  it("con contratos no se borra: se archiva", () => {
    expect(canArchiveTenant({ archivedAt: null }).ok).toBe(true);
    expect(canArchiveTenant({ archivedAt: new Date() })).toEqual({ ok: false, reason: "already-archived" });
  });
  // R-ALQ-29
  it("un archivado se puede desarchivar y no puede ser titular", () => {
    expect(canUnarchiveTenant({ archivedAt: new Date() }).ok).toBe(true);
    expect(canUnarchiveTenant({ archivedAt: null })).toEqual({ ok: false, reason: "not-archived" });
    expect(canBeLeaseHolder({ archivedAt: new Date() })).toBe(false);
    expect(canBeLeaseHolder({ archivedAt: null })).toBe(true);
  });
});

describe("groupActiveLeasesByTenant", () => {
  const TODAY = "2026-11-11";
  const row = (tenantId: string, startDate: string, endDate: string, terminationDate: string | null = null) => ({
    tenantId,
    leaseId: `${tenantId}-${startDate}`,
    startDate,
    endDate,
    terminationDate,
  });

  // R-EST-12, R-ALQ-13
  it("incluye al inquilino con un contrato vigente hoy, extremos incluidos", () => {
    const grouped = groupActiveLeasesByTenant([row("a", "2026-11-11", "2027-01-01"), row("b", "2026-01-01", "2026-11-11")], TODAY);
    expect([...grouped.keys()]).toEqual(["a", "b"]);
  });
  // R-EST-12, R-ALQ-14
  it("excluye el contrato que empieza despues de hoy", () => {
    expect(groupActiveLeasesByTenant([row("a", "2026-11-12", "2027-01-01")], TODAY).size).toBe(0);
  });
  // R-EST-12, R-ALQ-13
  it("excluye el contrato finalizado", () => {
    expect(groupActiveLeasesByTenant([row("a", "2025-01-01", "2026-11-10")], TODAY).size).toBe(0);
  });
  // R-EST-12, R-ALQ-31
  it("usa la fecha de fin efectiva: una rescision pasada lo excluye", () => {
    expect(groupActiveLeasesByTenant([row("a", "2026-01-01", "2027-01-01", "2026-11-10")], TODAY).size).toBe(0);
    expect(groupActiveLeasesByTenant([row("a", "2026-01-01", "2027-01-01", "2026-11-11")], TODAY).size).toBe(1);
  });
  // R-EST-12
  it("agrupa por inquilino y deja solo los contratos vigentes", () => {
    const grouped = groupActiveLeasesByTenant(
      [row("a", "2025-01-01", "2026-01-01"), row("a", "2026-06-01", "2027-06-01"), row("a", "2026-07-01", "2027-07-01"), row("b", "2027-01-01", "2028-01-01")],
      TODAY,
    );
    expect(grouped.get("a")?.map((r) => r.startDate)).toEqual(["2026-06-01", "2026-07-01"]);
    expect(grouped.has("b")).toBe(false);
  });
});
