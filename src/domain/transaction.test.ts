import { describe, expect, it } from "vitest";
import {
  canModifyTransactions,
  formatCents,
  isValidDate,
  isValidReceiptUrl,
  parseAmountToCents,
  sumCents,
} from "./transaction";

describe("importe", () => {
  // R-MOV-07, R-MOV-08
  it("convierte a centimos enteros con punto o coma decimal", () => {
    expect(parseAmountToCents("52")).toBe(5200);
    expect(parseAmountToCents("52,5")).toBe(5250);
    expect(parseAmountToCents("1234.56")).toBe(123456);
    expect(parseAmountToCents(" 0,01 ")).toBe(1);
  });

  // R-MOV-07
  it("rechaza 0, negativos, mas de 2 decimales y texto", () => {
    for (const value of ["0", "0,00", "-50", "10.555", "", "abc", "1,2,3"]) {
      expect(parseAmountToCents(value), value).toBeNull();
    }
  });

  // R-MOV-08
  it("suma sin errores de coma flotante", () => {
    expect(sumCents([parseAmountToCents("0.10")!, parseAmountToCents("0.20")!])).toBe(30);
  });

  it("formatea en euros con coma decimal", () => {
    expect(formatCents(123450)).toBe("1.234,50 €");
    expect(formatCents(5200)).toBe("52,00 €");
  });
});

describe("fecha", () => {
  // R-MOV-05
  it("admite fechas futuras y rechaza fechas inexistentes", () => {
    expect(isValidDate("2099-01-31")).toBe(true);
    expect(isValidDate("2026-02-30")).toBe(false);
    expect(isValidDate("31/01/2026")).toBe(false);
    expect(isValidDate("")).toBe(false);
  });
});

describe("justificante", () => {
  // R-MOV-12
  it("solo admite URL absoluta http o https", () => {
    expect(isValidReceiptUrl("https://drive.example.com/a")).toBe(true);
    expect(isValidReceiptUrl("javascript:alert(1)")).toBe(false);
    expect(isValidReceiptUrl("/relativa")).toBe(false);
  });
});

describe("inmueble archivado", () => {
  // R-MOV-14
  it("no admite crear, modificar ni borrar movimientos", () => {
    expect(canModifyTransactions({ archivedAt: null })).toBe(true);
    expect(canModifyTransactions({ archivedAt: new Date() })).toBe(false);
  });
});
