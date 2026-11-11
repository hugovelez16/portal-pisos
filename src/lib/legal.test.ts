import { describe, expect, it } from "vitest";
import { LEGAL, LEGAL_PAGES } from "./legal";

describe("legal", () => {
  // D12 (responsable del tratamiento: Vesotel)
  it("define los datos de Vesotel en un unico modulo", () => {
    expect(LEGAL.razonSocial).toBe("Vesotel Soporte y Telecomunicaciones, S.L.");
    expect(LEGAL.nif).toBe("B21887302");
    expect(LEGAL.email).toBe("hola@vesotel.com");
    expect(LEGAL.domicilio).toContain("López de Hoyos 38");
  });

  it("expone las tres paginas legales con su ruta", () => {
    expect(LEGAL_PAGES.map((p) => p.href)).toEqual(["/legal/aviso-legal", "/legal/privacidad", "/legal/cookies"]);
  });
});
