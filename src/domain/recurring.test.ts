import { describe, expect, it } from "vitest";
import {
  collectPending,
  isProposable,
  isValidDayOfMonth,
  nextDateAfter,
  nextDateAfterEdit,
  occurrenceDate,
  pendingDates,
  startDateMatchesDay,
  validateClaim,
  validateLeaseTemplate,
  validateTemplateDates,
  type PendingSource,
  type TemplateState,
} from "./recurring";

const monthly = { startDate: "2028-01-31", dayOfMonth: 31, periodicity: "monthly" } as const;

function state(overrides: Partial<TemplateState> = {}): TemplateState {
  return {
    startDate: "2026-01-05",
    dayOfMonth: 5,
    periodicity: "monthly",
    nextDate: "2026-01-05",
    endDate: null,
    paused: false,
    propertyArchived: false,
    serviceContractEndDate: null,
    lease: null,
    ...overrides,
  };
}

describe("occurrenceDate", () => {
  // R-REC-14
  it("recorta al ultimo dia del mes sin arrastrar el recorte", () => {
    expect([0, 1, 2, 3].map((n) => occurrenceDate(monthly, n))).toEqual([
      "2028-01-31",
      "2028-02-29",
      "2028-03-31",
      "2028-04-30",
    ]);
  });
  it("febrero de un año no bisiesto acaba el 28", () => {
    expect(occurrenceDate({ startDate: "2027-01-30", dayOfMonth: 30, periodicity: "monthly" }, 1)).toBe("2027-02-28");
  });
  it("anual desde el 29 de febrero: 28 en los no bisiestos y 29 en el bisiesto", () => {
    const leap = { startDate: "2028-02-29", dayOfMonth: 29, periodicity: "annual" } as const;
    expect([1, 2, 3, 4].map((n) => occurrenceDate(leap, n))).toEqual(["2029-02-28", "2030-02-28", "2031-02-28", "2032-02-29"]);
  });
  // R-REC-08
  it("cada periodicidad avanza 1, 2, 3, 6 o 12 meses y cruza de año", () => {
    const base = { startDate: "2026-11-10", dayOfMonth: 10 };
    expect(occurrenceDate({ ...base, periodicity: "monthly" }, 2)).toBe("2027-01-10");
    expect(occurrenceDate({ ...base, periodicity: "bimonthly" }, 1)).toBe("2027-01-10");
    expect(occurrenceDate({ ...base, periodicity: "quarterly" }, 1)).toBe("2027-02-10");
    expect(occurrenceDate({ ...base, periodicity: "semiannual" }, 1)).toBe("2027-05-10");
    expect(occurrenceDate({ ...base, periodicity: "annual" }, 1)).toBe("2027-11-10");
  });
});

describe("validaciones", () => {
  // R-REC-09
  it("dayOfMonth es un entero de 1 a 31", () => {
    expect(isValidDayOfMonth(1)).toBe(true);
    expect(isValidDayOfMonth(31)).toBe(true);
    expect(isValidDayOfMonth(0)).toBe(false);
    expect(isValidDayOfMonth(32)).toBe(false);
    expect(isValidDayOfMonth(1.5)).toBe(false);
  });
  it("el dia de startDate es dayOfMonth o el ultimo del mes si es mas corto", () => {
    expect(startDateMatchesDay("2027-02-28", 31)).toBe(true);
    expect(startDateMatchesDay("2027-02-28", 28)).toBe(true);
    expect(startDateMatchesDay("2027-02-10", 15)).toBe(false);
    expect(startDateMatchesDay("2027-03-30", 31)).toBe(false);
  });
  // R-REC-10
  it("endDate igual o posterior a startDate", () => {
    expect(validateTemplateDates({ startDate: "2027-01-01", endDate: null })).toBeNull();
    expect(validateTemplateDates({ startDate: "2027-01-01", endDate: "2027-01-01" })).toBeNull();
    expect(validateTemplateDates({ startDate: "2027-01-01", endDate: "2026-12-31" })).toBe("end-before-start");
  });
  // R-REC-12
  it("plantilla de alquiler: ingreso, mensual, categoria rent y sin importe", () => {
    const ok = { kind: "income", periodicity: "monthly", categoryCode: "rent", amountCents: null } as const;
    expect(validateLeaseTemplate(ok)).toBeNull();
    expect(validateLeaseTemplate({ ...ok, kind: "expense" })).toBe("not-income");
    expect(validateLeaseTemplate({ ...ok, periodicity: "annual" })).toBe("not-monthly");
    expect(validateLeaseTemplate({ ...ok, categoryCode: "otherIncome" })).toBe("not-rent");
    expect(validateLeaseTemplate({ ...ok, amountCents: 70000 })).toBe("has-amount");
  });
});

describe("nextDateAfter y nextDateAfterEdit", () => {
  // R-REC-22, R-REC-23
  it("avanza a la ocurrencia siguiente a la dada", () => {
    expect(nextDateAfter(monthly, "2028-01-31")).toBe("2028-02-29");
    expect(nextDateAfter(monthly, "2028-02-29")).toBe("2028-03-31");
    expect(nextDateAfter(monthly, "2028-02-01")).toBe("2028-02-29");
  });
  // R-REC-15, R-REC-16
  it("al editar, primera ocurrencia de la serie nueva igual o posterior al nextDate anterior", () => {
    const quarterly = { startDate: "2027-01-01", dayOfMonth: 1, periodicity: "quarterly" } as const;
    expect(nextDateAfterEdit(quarterly, "2027-05-01")).toBe("2027-07-01");
    expect(nextDateAfterEdit(quarterly, "2027-04-01")).toBe("2027-04-01");
    // Primera fecha posterior al nextDate anterior: la serie empieza en startDate.
    expect(nextDateAfterEdit({ ...quarterly, startDate: "2027-10-01" }, "2027-05-01")).toBe("2027-10-01");
  });
});

describe("isProposable", () => {
  const today = "2026-03-20";
  // R-REC-17
  it("propone una ocurrencia vencida de una plantilla activa", () => {
    expect(isProposable(state(), "2026-01-05", today)).toBe(true);
  });
  it("no propone fechas futuras ni anteriores a nextDate", () => {
    expect(isProposable(state(), "2026-04-05", today)).toBe(false);
    expect(isProposable(state({ nextDate: "2026-02-05" }), "2026-01-05", today)).toBe(false);
  });
  // R-REC-25
  it("no propone si la plantilla esta pausada", () => {
    expect(isProposable(state({ paused: true }), "2026-01-05", today)).toBe(false);
  });
  // R-REC-26, R-MOV-14
  it("no propone si el inmueble esta archivado", () => {
    expect(isProposable(state({ propertyArchived: true }), "2026-01-05", today)).toBe(false);
  });
  it("no propone despues de endDate; el mismo dia si", () => {
    expect(isProposable(state({ endDate: "2026-02-04" }), "2026-02-05", today)).toBe(false);
    expect(isProposable(state({ endDate: "2026-02-05" }), "2026-02-05", today)).toBe(true);
  });
  it("no propone despues de la baja del contrato de servicio", () => {
    expect(isProposable(state({ serviceContractEndDate: "2026-02-10" }), "2026-03-05", today)).toBe(false);
    expect(isProposable(state({ serviceContractEndDate: "2026-02-10" }), "2026-02-05", today)).toBe(true);
  });
  // R-ALQ-13, R-ALQ-31
  it("solo propone si el contrato de alquiler esta vigente en esa fecha", () => {
    const lease = { startDate: "2026-02-01", endDate: "2027-01-31", terminationDate: null };
    expect(isProposable(state({ lease }), "2026-01-05", today)).toBe(false);
    expect(isProposable(state({ lease }), "2026-02-05", today)).toBe(true);
    const terminated = { ...lease, terminationDate: "2026-02-28" };
    expect(isProposable(state({ lease: terminated }), "2026-03-05", today)).toBe(false);
  });
});

describe("pendingDates", () => {
  // R-REC-18
  it("una pendiente por periodo atrasado, en orden", () => {
    expect(pendingDates(state(), "2026-03-20")).toEqual(["2026-01-05", "2026-02-05", "2026-03-05"]);
  });
  it("hoy cuenta como vencido", () => {
    expect(pendingDates(state({ nextDate: "2026-03-05" }), "2026-03-05")).toEqual(["2026-03-05"]);
  });
  it("salta las ocurrencias que no se proponen (antes del inicio del alquiler)", () => {
    const lease = { startDate: "2026-02-01", endDate: "2027-01-31", terminationDate: null };
    expect(pendingDates(state({ lease }), "2026-03-20")).toEqual(["2026-02-05", "2026-03-05"]);
  });
  it("sin pendientes si esta pausada, archivada o terminada", () => {
    expect(pendingDates(state({ paused: true }), "2026-03-20")).toEqual([]);
    expect(pendingDates(state({ propertyArchived: true }), "2026-03-20")).toEqual([]);
    expect(pendingDates(state({ endDate: "2025-12-31", startDate: "2025-12-05", nextDate: "2026-01-05" }), "2026-03-20")).toEqual([]);
  });
});

describe("validateClaim", () => {
  const today = "2026-03-20";
  // R-REC-18, R-REC-22
  it("solo la pendiente mas antigua admite confirmar u omitir", () => {
    expect(validateClaim(state(), "2026-01-05", today)).toEqual({ ok: true, nextDate: "2026-02-05" });
    expect(validateClaim(state(), "2026-02-05", today)).toEqual({ ok: false });
  });
  it("una ocurrencia ya confirmada no se vuelve a aceptar", () => {
    expect(validateClaim(state({ nextDate: "2026-02-05" }), "2026-01-05", today)).toEqual({ ok: false });
  });
  it("si se saltan ocurrencias no propuestas, avanza tras la confirmada", () => {
    const lease = { startDate: "2026-02-01", endDate: "2027-01-31", terminationDate: null };
    expect(validateClaim(state({ lease }), "2026-02-05", today)).toEqual({ ok: true, nextDate: "2026-03-05" });
  });
});

describe("collectPending", () => {
  const base = { propertyId: "p1", propertyAlias: "Piso", label: "Comunidad", kind: "expense" as const, amountCents: 6000, leaseId: null };
  it("ordena por fecha y marca la mas antigua de cada plantilla", () => {
    const sources: PendingSource[] = [
      { ...base, id: "b", ...state({ startDate: "2026-02-01", dayOfMonth: 1, nextDate: "2026-02-01" }) },
      { ...base, id: "a", ...state() },
    ];
    const pending = collectPending(sources, "2026-03-02");
    expect(pending.map((p) => [p.templateId, p.date, p.actionable])).toEqual([
      ["a", "2026-01-05", true],
      ["b", "2026-02-01", true],
      ["a", "2026-02-05", false],
      ["b", "2026-03-01", false],
    ]);
  });
});
