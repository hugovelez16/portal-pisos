import { describe, expect, it } from "vitest";
import { parseInformalReceipt, proposeSubject } from "./informal";

describe("asunto propuesto del recibo informal", () => {
  // R-RCB-06
  it("renta con agua repercutida", () => {
    expect(
      proposeSubject("2026-11-03", [
        { lineType: "baseRent", serviceType: null },
        { lineType: "passThrough", serviceType: "water" },
      ]),
    ).toBe("Renta noviembre 2026 + agua repercutida");
  });

  // R-RCB-06, R-ALQ-19
  it("renta con IBI repercutido", () => {
    expect(
      proposeSubject("2026-11-03", [
        { lineType: "baseRent", serviceType: null },
        { lineType: "passThrough", serviceType: "propertyTax" },
      ]),
    ).toBe("Renta noviembre 2026 + IBI repercutido");
  });

  // R-RCB-06
  it("solo renta", () => {
    expect(proposeSubject("2026-01-15", [{ lineType: "baseRent", serviceType: null }])).toBe("Renta enero 2026");
  });

  // R-RCB-06
  it("varios suministros, cada uno con su genero", () => {
    expect(
      proposeSubject("2026-12-01", [
        { lineType: "baseRent", serviceType: null },
        { lineType: "passThrough", serviceType: "electricity" },
        { lineType: "passThrough", serviceType: "gas" },
      ]),
    ).toBe("Renta diciembre 2026 + luz repercutida + gas repercutido");
  });
});

describe("validacion del recibo informal", () => {
  const base = { fecha: "2026-11-03", importe: "800", asunto: "Renta noviembre 2026", paga: "Ana Ruiz", cobra: "Hugo" };

  // R-RCB-11
  it("acepta datos validos y pasa el importe a centimos", () => {
    const result = parseInformalReceipt(base);
    expect(result).toEqual({
      ok: true,
      value: { date: "2026-11-03", amountCents: 80000, subject: "Renta noviembre 2026", payer: "Ana Ruiz", issuer: "Hugo" },
    });
  });

  // R-RCB-11
  it.each(["0", "-50", "10,555", "abc", ""])("rechaza el importe %j", (importe) => {
    const result = parseInformalReceipt({ ...base, importe });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.importe).toBeDefined();
  });

  // R-RCB-07
  it("rechaza fecha invalida y campos vacios", () => {
    const result = parseInformalReceipt({ ...base, fecha: "2026-02-30", asunto: " ", paga: "", cobra: "" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors).sort()).toEqual(["asunto", "cobra", "fecha", "paga"]);
  });
});
