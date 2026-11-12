import { describe, expect, it } from "vitest";
import {
  addDays,
  collectNotices,
  daysUntil,
  generatesNotices,
  hasNotice,
  leaseNoticeDate,
  serviceNoticeDate,
  validateExpiryNoticeDays,
  validateProfileName,
} from "./expiry-notice";

const TODAY = "2026-11-12";

describe("validateExpiryNoticeDays", () => {
  // R-USR-46
  it("acepta de 7 a 180, ambos incluidos", () => {
    expect(validateExpiryNoticeDays(7)).toBe(true);
    expect(validateExpiryNoticeDays(60)).toBe(true);
    expect(validateExpiryNoticeDays(180)).toBe(true);
  });
  it("rechaza fuera de rango y no enteros", () => {
    expect(validateExpiryNoticeDays(5)).toBe(false);
    expect(validateExpiryNoticeDays(6)).toBe(false);
    expect(validateExpiryNoticeDays(181)).toBe(false);
    expect(validateExpiryNoticeDays(200)).toBe(false);
    expect(validateExpiryNoticeDays(60.5)).toBe(false);
    expect(validateExpiryNoticeDays(Number.NaN)).toBe(false);
  });
});

describe("validateProfileName", () => {
  // R-USR-46 (campo name obligatorio, sin espacios en los extremos)
  it("recorta y rechaza vacio", () => {
    expect(validateProfileName("  Marta López  ")).toBe("Marta López");
    expect(validateProfileName("   ")).toBeNull();
    expect(validateProfileName("")).toBeNull();
  });
});

describe("addDays y daysUntil", () => {
  it("suma dias cruzando mes y anio", () => {
    expect(addDays("2026-11-12", 60)).toBe("2027-01-11");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-11-12", 0)).toBe("2026-11-12");
  });
  it("cuenta dias entre fechas", () => {
    expect(daysUntil("2026-11-12", TODAY)).toBe(0);
    expect(daysUntil("2026-12-15", TODAY)).toBe(33);
  });
});

describe("leaseNoticeDate", () => {
  // R-ALQ-36: fecha de fin efectiva de un contrato vigente
  const lease = { startDate: "2026-01-01", endDate: "2027-01-31", terminationDate: null };
  it("usa endDate si no hay rescision", () => {
    expect(leaseNoticeDate(lease, TODAY)).toBe("2027-01-31");
  });
  it("usa terminationDate si existe", () => {
    expect(leaseNoticeDate({ ...lease, terminationDate: "2026-12-20" }, TODAY)).toBe("2026-12-20");
  });
  it("no hay aviso si no esta vigente (finalizado o futuro)", () => {
    expect(leaseNoticeDate({ ...lease, endDate: "2026-11-11" }, TODAY)).toBeNull();
    expect(leaseNoticeDate({ ...lease, startDate: "2026-11-13" }, TODAY)).toBeNull();
  });
  it("vigente el ultimo dia", () => {
    expect(leaseNoticeDate({ ...lease, endDate: TODAY }, TODAY)).toBe(TODAY);
  });
});

describe("serviceNoticeDate", () => {
  // R-SRV-34, R-SRV-16
  it("usa renewalDate si tiene valor", () => {
    expect(serviceNoticeDate({ renewalDate: "2026-12-15", endDate: "2027-01-10" }, TODAY)).toBe("2026-12-15");
  });
  it("usa endDate si no hay renewalDate", () => {
    expect(serviceNoticeDate({ renewalDate: null, endDate: "2027-01-10" }, TODAY)).toBe("2027-01-10");
  });
  it("sin ninguna no hay aviso", () => {
    expect(serviceNoticeDate({ renewalDate: null, endDate: null }, TODAY)).toBeNull();
  });
  it("dado de baja no genera aviso aunque tenga renewalDate", () => {
    expect(serviceNoticeDate({ renewalDate: "2026-12-15", endDate: "2026-11-11" }, TODAY)).toBeNull();
  });
  it("endDate igual a hoy sigue vigente", () => {
    expect(serviceNoticeDate({ renewalDate: null, endDate: TODAY }, TODAY)).toBe(TODAY);
  });
});

describe("hasNotice", () => {
  // R-USR-47: entre hoy y hoy + dias, ambos incluidos
  it("incluye hoy y hoy mas la antelacion", () => {
    expect(hasNotice(TODAY, TODAY, 60)).toBe(true);
    expect(hasNotice("2027-01-11", TODAY, 60)).toBe(true);
  });
  it("excluye el dia anterior a hoy y el posterior al limite", () => {
    expect(hasNotice("2026-11-11", TODAY, 60)).toBe(false);
    expect(hasNotice("2027-01-12", TODAY, 60)).toBe(false);
  });
  it("sin fecha de aviso no hay aviso", () => {
    expect(hasNotice(null, TODAY, 60)).toBe(false);
  });
  it("respeta el minimo y el maximo", () => {
    expect(hasNotice("2026-11-19", TODAY, 7)).toBe(true);
    expect(hasNotice("2026-11-20", TODAY, 7)).toBe(false);
    expect(hasNotice("2027-05-11", TODAY, 180)).toBe(true);
    expect(hasNotice("2027-05-12", TODAY, 180)).toBe(false);
  });
});

describe("generatesNotices", () => {
  // R-USR-34, R-INM-25, R-ALQ-22, R-SRV-22
  it("un inmueble archivado no genera avisos", () => {
    expect(generatesNotices({ archivedAt: new Date() })).toBe(false);
    expect(generatesNotices({ archivedAt: null })).toBe(true);
  });
});

describe("collectNotices", () => {
  // R-USR-47, R-USR-34, R-ALQ-36, R-SRV-34: ordenados por fecha de aviso
  const lease = (id: string, endDate: string, archivedAt: Date | null = null) => ({
    kind: "lease" as const, id, label: "Contrato de alquiler", propertyId: "p1", propertyAlias: "Centro", archivedAt,
    startDate: "2026-01-01", endDate, terminationDate: null,
  });
  const service = (id: string, renewalDate: string | null, endDate: string | null, archivedAt: Date | null = null) => ({
    kind: "service" as const, id, label: "Seguro", propertyId: "p1", propertyAlias: "Centro", archivedAt, renewalDate, endDate,
  });

  it("incluye solo los que caen en la ventana, ordenados por fecha", () => {
    const notices = collectNotices(
      [lease("l1", "2026-12-31"), lease("l2", "2028-01-01"), service("s1", "2026-12-15", null), service("s2", null, null)],
      TODAY,
      60,
    );
    expect(notices.map((n) => [n.id, n.date, n.days])).toEqual([
      ["s1", "2026-12-15", 33],
      ["l1", "2026-12-31", 49],
    ]);
  });
  it("excluye contratos de inmuebles archivados", () => {
    const notices = collectNotices([lease("l1", "2026-12-31", new Date()), service("s1", "2026-12-15", null, new Date())], TODAY, 60);
    expect(notices).toEqual([]);
  });
});
