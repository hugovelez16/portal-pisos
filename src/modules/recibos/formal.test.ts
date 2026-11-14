import { describe, expect, it } from "vitest";
import { formatReceiptNumber, isIssuerComplete, nextReceiptNumber, parseFormalReceipt, parseIssuer, proposePeriod } from "./formal";

const valid = {
  fecha: "2026-11-03",
  periodo: "Noviembre 2026",
  importe: "800,00",
  concepto: "Renta noviembre 2026",
  paga: "Lucía Pérez",
  nifs: "12345678Z",
  inmueble: "Calle Mayor 12 · 28013 Madrid",
};

describe("numeracion del recibo formal", () => {
  // R-RCB-14
  it("el primero es 1 y el siguiente es el maximo mas 1", () => {
    expect(nextReceiptNumber(null)).toBe(1);
    expect(nextReceiptNumber(0)).toBe(1);
    expect(nextReceiptNumber(7)).toBe(8);
  });

  // R-RCB-14, R-RCB-22
  it("se muestra con cuatro cifras", () => {
    expect(formatReceiptNumber(1)).toBe("R-0001");
    expect(formatReceiptNumber(42)).toBe("R-0042");
    expect(formatReceiptNumber(12345)).toBe("R-12345");
  });
});

describe("datos para recibos", () => {
  // R-RCB-12
  it("recorta los campos y exige los tres para emitir", () => {
    const issuer = parseIssuer({ nombre: "  Ana Ruiz ", nif: "", domicilio: "C/ Sol 1" });
    expect(issuer).toEqual({ issuerName: "Ana Ruiz", issuerId: "", issuerAddress: "C/ Sol 1" });
    expect(isIssuerComplete(issuer)).toBe(false);
    expect(isIssuerComplete({ ...issuer, issuerId: "12345678Z" })).toBe(true);
    expect(isIssuerComplete(null)).toBe(false);
  });
});

describe("validar el recibo formal", () => {
  it("acepta un recibo correcto", () => {
    const result = parseFormalReceipt(valid);
    expect(result).toEqual({
      ok: true,
      value: {
        issueDate: "2026-11-03",
        period: "Noviembre 2026",
        amountCents: 80000,
        concept: "Renta noviembre 2026",
        payerNames: "Lucía Pérez",
        payerIds: "12345678Z",
        propertyAddress: "Calle Mayor 12 · 28013 Madrid",
      },
    });
  });

  // R-RCB-13
  it.each(["0", "-50", "10,555", "abc", ""])("rechaza el importe %j", (importe) => {
    const result = parseFormalReceipt({ ...valid, importe });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.importe).toBeDefined();
  });

  // R-RCB-16
  it("exige periodo, concepto, pagadores e inmueble; los NIF son opcionales", () => {
    const result = parseFormalReceipt({ ...valid, periodo: " ", concepto: "", paga: "", inmueble: "", nifs: "" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors).sort()).toEqual(["concepto", "inmueble", "paga", "periodo"]);
    const sinNif = parseFormalReceipt({ ...valid, nifs: "  " });
    expect(sinNif.ok && sinNif.value.payerIds).toBeNull();
  });

  it("rechaza una fecha invalida", () => {
    const result = parseFormalReceipt({ ...valid, fecha: "2026-13-40" });
    expect(result.ok).toBe(false);
  });
});

describe("periodo propuesto", () => {
  // R-RCB-05
  it("sale de la fecha del cobro con el mes en mayuscula inicial", () => {
    expect(proposePeriod("2026-11-03")).toBe("Noviembre 2026");
    expect(proposePeriod("2027-01-31")).toBe("Enero 2027");
  });
});
