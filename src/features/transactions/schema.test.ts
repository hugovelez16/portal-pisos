import { describe, expect, it } from "vitest";
import { filtersSchema, parseTransactionForm } from "./schema";

const UUID = "3f2b8a52-6c1d-4e5a-9a77-0c1d2e3f4a5b";

function form(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

const valid = { propertyId: UUID, kind: "expense", date: "2026-11-11", amount: "52,5", categoryId: UUID };

describe("parseTransactionForm", () => {
  // R-MOV-05, R-MOV-07, R-MOV-08
  it("acepta un alta valida y guarda el importe en centimos", () => {
    const result = parseTransactionForm(form(valid));
    expect(result).toMatchObject({ ok: true, data: { amount: 5250, kind: "expense", date: "2026-11-11" } });
  });

  // R-MOV-05
  it("admite fechas futuras", () => {
    expect(parseTransactionForm(form({ ...valid, date: "2099-12-31" })).ok).toBe(true);
  });

  // R-MOV-05
  it("exige inmueble, tipo, fecha, importe y categoria", () => {
    const result = parseTransactionForm(form({}));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(Object.keys(result.fieldErrors).sort()).toEqual(["amount", "categoryId", "date", "kind", "propertyId"]);
    }
  });

  // R-MOV-06
  it("rechaza un tipo desconocido", () => {
    expect(parseTransactionForm(form({ ...valid, kind: "refund" })).ok).toBe(false);
  });

  // R-MOV-07
  it("rechaza importes 0, negativos y con mas de 2 decimales", () => {
    for (const amount of ["0", "-50", "10.555"]) {
      expect(parseTransactionForm(form({ ...valid, amount })).ok, amount).toBe(false);
    }
  });

  // R-MOV-12, R-ENL-03
  it("rechaza un enlace con esquema distinto de http o https", () => {
    const result = parseTransactionForm(form({ ...valid, links: JSON.stringify([{ name: "Factura", url: "javascript:alert(1)" }]) }));
    expect(result).toMatchObject({ ok: false, fieldErrors: { links: expect.stringContaining("Enlace 1") } });
    const ok = parseTransactionForm(form({ ...valid, links: JSON.stringify([{ name: " Factura ", url: "https://nube.example/a.pdf" }]) }));
    expect(ok).toMatchObject({ ok: true, data: { links: [{ name: "Factura", url: "https://nube.example/a.pdf" }] } });
  });

  // R-MOV-13
  it("recorta las notas y guarda un opcional vacio sin valor", () => {
    const result = parseTransactionForm(form({ ...valid, notes: "  luz de octubre ", links: "" }));
    expect(result).toMatchObject({ ok: true, data: { notes: "luz de octubre", links: [] } });
  });

  // R-MOV-01
  it("descarta un owner_id que llegue en la peticion", () => {
    const result = parseTransactionForm(form({ ...valid, ownerId: "otro", owner_id: "otro" }));
    expect(result.ok && "ownerId" in result.data).toBe(false);
    expect(result.ok && "owner_id" in result.data).toBe(false);
  });
});

describe("filtersSchema", () => {
  it("ignora valores invalidos en vez de fallar", () => {
    expect(filtersSchema.parse({ inmueble: "x", tipo: "zzz", desde: "2026-13-40", hasta: "2026-01-31" })).toEqual({
      hasta: "2026-01-31",
    });
  });

  // R-MOV-47
  it("acepta repercusion=sin e ignora otros valores", () => {
    expect(filtersSchema.parse({ repercusion: "sin" })).toEqual({ repercusion: "sin" });
    expect(filtersSchema.parse({ repercusion: "todo" })).toEqual({});
  });
});
