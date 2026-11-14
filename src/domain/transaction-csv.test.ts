import { describe, expect, it } from "vitest";
import { exportFileName, TRANSACTION_CSV_HEADER, transactionsToCsv, type TransactionCsvRow } from "./transaction-csv";

const row: TransactionCsvRow = {
  date: "2026-03-05",
  propertyAlias: "Piso Centro",
  kind: "expense",
  categoryName: "Luz",
  amountCents: 123450,
  contractLabel: "Luz - Iberdrola",
  links: [{ name: "Factura", url: "https://example.com/f.pdf" }],
  notes: "enero; febrero",
};

// R-MOV-32
describe("transactionsToCsv", () => {
  it("emite la cabecera fija y una fila por movimiento", () => {
    const lines = transactionsToCsv([row, { ...row, kind: "income", amountCents: 5 }]).split("\r\n");
    expect(lines[0]).toBe(`﻿${TRANSACTION_CSV_HEADER.join(";")}`);
    expect(TRANSACTION_CSV_HEADER).toEqual([
      "fecha",
      "inmueble",
      "tipo",
      "categoría",
      "importe",
      "contrato enlazado",
      "enlaces",
      "notas",
    ]);
    expect(lines[1]).toBe('2026-03-05;Piso Centro;Gasto;Luz;1234,50;Luz - Iberdrola;Factura: https://example.com/f.pdf;"enero; febrero"');
    expect(lines[2]).toBe("2026-03-05;Piso Centro;Ingreso;Luz;0,05;Luz - Iberdrola;Factura: https://example.com/f.pdf;\"enero; febrero\"");
    expect(lines).toHaveLength(4);
  });

  it("deja vacios los campos opcionales ausentes", () => {
    const csv = transactionsToCsv([{ ...row, contractLabel: null, links: [], notes: null }]);
    expect(csv.split("\r\n")[1]).toBe("2026-03-05;Piso Centro;Gasto;Luz;1234,50;;;");
  });

  it("neutraliza formulas en textos de usuario pero no en el importe", () => {
    const csv = transactionsToCsv([{ ...row, propertyAlias: "=A1", notes: "@x" }]);
    expect(csv.split("\r\n")[1]).toBe("2026-03-05;'=A1;Gasto;Luz;1234,50;Luz - Iberdrola;Factura: https://example.com/f.pdf;'@x");
  });
});

// R-MOV-32
describe("exportFileName", () => {
  it("es movimientos-AAAA-MM-DD.csv", () => {
    expect(exportFileName("2026-11-12")).toBe("movimientos-2026-11-12.csv");
  });
});
