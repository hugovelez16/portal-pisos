import { describe, expect, it } from "vitest";
import {
  expensesByCategory,
  isInPeriod,
  parsePeriod,
  periodLabel,
  shiftPeriod,
  summarize,
  summarizeByMonth,
  summarizeByProperty,
  type SummaryTransaction,
} from "./summary";

const tx = (
  propertyId: string,
  kind: "income" | "expense",
  date: string,
  amountCents: number,
  category = "Otros",
): SummaryTransaction => ({ propertyId, kind, date, amountCents, categoryId: category, categoryName: category });

const MARCH = { kind: "month", year: 2026, month: 3 } as const;
const YEAR = { kind: "year", year: 2026 } as const;

// Caso del dominio: cobro 745, luz 52, comunidad 60 en marzo.
const centro = [
  tx("a", "income", "2026-03-01", 74500, "Alquiler"),
  tx("a", "expense", "2026-03-20", 5200, "Luz"),
  tx("a", "expense", "2026-03-05", 6000, "Comunidad"),
  tx("a", "income", "2026-04-01", 74500, "Alquiler"),
  tx("a", "expense", "2025-12-31", 1000, "Seguro"),
];

describe("periodo", () => {
  it("incluye el primer y el ultimo dia del mes y del anio", () => {
    expect(isInPeriod("2026-03-01", MARCH)).toBe(true);
    expect(isInPeriod("2026-03-31", MARCH)).toBe(true);
    expect(isInPeriod("2026-04-01", MARCH)).toBe(false);
    expect(isInPeriod("2026-02-28", MARCH)).toBe(false);
    expect(isInPeriod("2026-12-31", YEAR)).toBe(true);
    expect(isInPeriod("2027-01-01", YEAR)).toBe(false);
  });

  it("interpreta el periodo de la URL y cae al valor por defecto si es invalido", () => {
    const fallback = { kind: "year", year: 2026 } as const;
    expect(parsePeriod("mes", "2026-03", fallback)).toEqual(MARCH);
    expect(parsePeriod("anio", "2025", fallback)).toEqual({ kind: "year", year: 2025 });
    expect(parsePeriod("mes", "2026-13", fallback)).toEqual(fallback);
    expect(parsePeriod("mes", "basura", fallback)).toEqual(fallback);
    expect(parsePeriod("anio", "99999", fallback)).toEqual(fallback);
    expect(parsePeriod(undefined, undefined, fallback)).toEqual(fallback);
  });

  it("avanza y retrocede, con salto de anio", () => {
    expect(shiftPeriod({ kind: "month", year: 2026, month: 1 }, -1)).toEqual({ kind: "month", year: 2025, month: 12 });
    expect(shiftPeriod({ kind: "month", year: 2026, month: 12 }, 1)).toEqual({ kind: "month", year: 2027, month: 1 });
    expect(shiftPeriod(YEAR, -1)).toEqual({ kind: "year", year: 2025 });
  });

  it("etiqueta en español", () => {
    expect(periodLabel(MARCH)).toBe("Marzo 2026");
    expect(periodLabel(YEAR)).toBe("2026");
  });
});

describe("totales", () => {
  // R-MOV-29, R-MOV-30
  it("neto de marzo: cobro 745, luz 52, comunidad 60 = 633", () => {
    expect(summarize(centro, MARCH)).toEqual({ incomeCents: 74500, expenseCents: 11200, netCents: 63300 });
  });

  // R-MOV-29
  it("suma el anio entero y admite neto negativo", () => {
    expect(summarize(centro, YEAR)).toEqual({ incomeCents: 149000, expenseCents: 11200, netCents: 137800 });
    expect(summarize([tx("a", "expense", "2026-05-01", 500)], YEAR).netCents).toBe(-500);
  });

  // R-MOV-08
  it("suma en centimos sin errores de coma flotante", () => {
    const list = [tx("a", "income", "2026-01-01", 10), tx("a", "income", "2026-01-02", 20)];
    expect(summarize(list, YEAR).incomeCents).toBe(30);
  });

  it("un periodo sin movimientos sale a cero", () => {
    expect(summarize([], YEAR)).toEqual({ incomeCents: 0, expenseCents: 0, netCents: 0 });
  });

  // R-MOV-29
  it("desglosa el anio en 12 meses", () => {
    const months = summarizeByMonth(centro, 2026);
    expect(months).toHaveLength(12);
    expect(months[2]).toEqual({ month: 3, incomeCents: 74500, expenseCents: 11200, netCents: 63300 });
    expect(months[3]).toEqual({ month: 4, incomeCents: 74500, expenseCents: 0, netCents: 74500 });
    expect(months[0]!.netCents).toBe(0);
  });
});

describe("por inmueble", () => {
  const properties = [
    { id: "a", alias: "Centro", archivedAt: null },
    { id: "b", alias: "Retiro", archivedAt: null },
    { id: "c", alias: "Norte", archivedAt: new Date("2026-06-10T00:00:00Z") },
    { id: "d", alias: "Vacio", archivedAt: null },
  ];
  const all = [
    ...centro,
    tx("b", "income", "2026-02-01", 100000),
    tx("b", "expense", "2026-02-10", 20000),
    tx("c", "income", "2026-01-15", 50000),
    tx("c", "expense", "2026-05-01", 60000),
  ];

  // R-MOV-31, R-INM-25
  it("los inmuebles archivados siguen contando y se marcan", () => {
    const { rows, total } = summarizeByProperty(all, properties, YEAR);
    const norte = rows.find((r) => r.propertyId === "c")!;
    expect(norte.archived).toBe(true);
    expect(norte.netCents).toBe(-10000);
    expect(total.netCents).toBe(137800 + 80000 - 10000);
  });

  // R-MOV-29
  it("ordena por neto descendente y el total es la suma de las filas", () => {
    const { rows, total } = summarizeByProperty(all, properties, YEAR);
    expect(rows.map((r) => r.propertyId)).toEqual(["a", "b", "d", "c"]);
    expect(total.incomeCents).toBe(rows.reduce((s, r) => s + r.incomeCents, 0));
    expect(total.expenseCents).toBe(rows.reduce((s, r) => s + r.expenseCents, 0));
  });

  it("un inmueble sin movimientos aparece a cero y el mes filtra", () => {
    const { rows } = summarizeByProperty(all, properties, MARCH);
    expect(rows.find((r) => r.propertyId === "d")).toMatchObject({ incomeCents: 0, expenseCents: 0, netCents: 0 });
    expect(rows.find((r) => r.propertyId === "b")!.netCents).toBe(0);
    expect(rows.find((r) => r.propertyId === "a")!.netCents).toBe(63300);
  });

  it("ignora movimientos de inmuebles que no estan en la lista", () => {
    const { total } = summarizeByProperty([tx("zzz", "income", "2026-01-01", 100)], properties, YEAR);
    expect(total.netCents).toBe(0);
  });
});

describe("gastos por categoria", () => {
  // R-MOV-29
  it("agrupa solo gastos del periodo, de mayor a menor", () => {
    expect(expensesByCategory(centro, MARCH)).toEqual([
      { categoryId: "Comunidad", categoryName: "Comunidad", cents: 6000 },
      { categoryId: "Luz", categoryName: "Luz", cents: 5200 },
    ]);
  });
});
