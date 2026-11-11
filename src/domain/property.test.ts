import { describe, expect, it } from "vitest";
import {
  DELETE_BLOCKED_MESSAGE,
  canArchiveProperty,
  canDeleteProperty,
  canEditProperty,
  canUnarchiveProperty,
  isArchived,
  isValidCadastralReference,
  isValidDeedUrl,
  isValidPostalCode,
  normalizeCadastralReference,
  normalizeOptionalText,
  normalizeText,
} from "./property";

const NO_ASSOCIATIONS = { serviceContracts: 0, leases: 0, transactions: 0 };

describe("normalizeText", () => {
  // R-INM-07
  it("quita los espacios al principio y al final", () => {
    expect(normalizeText("  Piso Centro  ")).toBe("Piso Centro");
  });

  // R-INM-06
  it("deja vacio un texto de solo espacios", () => {
    expect(normalizeText("   ")).toBe("");
  });
});

describe("normalizeOptionalText", () => {
  // R-INM-08
  it("guarda como sin valor un opcional vacio, con espacios o ausente", () => {
    expect(normalizeOptionalText("")).toBeNull();
    expect(normalizeOptionalText("  ")).toBeNull();
    expect(normalizeOptionalText(undefined)).toBeNull();
    expect(normalizeOptionalText(null)).toBeNull();
  });

  // R-INM-07
  it("recorta un opcional con valor", () => {
    expect(normalizeOptionalText("  2.º ")).toBe("2.º");
  });
});

describe("isValidPostalCode", () => {
  // R-INM-17
  it("acepta exactamente 5 digitos", () => {
    expect(isValidPostalCode("28013")).toBe(true);
    expect(isValidPostalCode("01001")).toBe(true);
  });

  // R-INM-17
  it("rechaza menos o mas de 5 digitos y los caracteres no numericos", () => {
    expect(isValidPostalCode("2800")).toBe(false);
    expect(isValidPostalCode("280130")).toBe(false);
    expect(isValidPostalCode("28A01")).toBe(false);
    expect(isValidPostalCode("")).toBe(false);
  });
});

describe("normalizeCadastralReference", () => {
  // R-INM-19
  it("guarda en mayusculas y sin espacios", () => {
    expect(normalizeCadastralReference("9872023 vh5797s 0001 wx")).toBe("9872023VH5797S0001WX");
  });

  // R-INM-08
  it("un valor vacio o de solo espacios queda sin valor", () => {
    expect(normalizeCadastralReference("   ")).toBeNull();
    expect(normalizeCadastralReference(undefined)).toBeNull();
  });
});

describe("isValidCadastralReference", () => {
  // R-INM-19
  it("acepta 20 caracteres alfanumericos en mayusculas", () => {
    expect(isValidCadastralReference("9872023VH5797S0001WX")).toBe(true);
  });

  // R-INM-19
  it("rechaza 19 caracteres, 21 caracteres y guiones", () => {
    expect(isValidCadastralReference("9872023VH5797S0001W")).toBe(false);
    expect(isValidCadastralReference("9872023VH5797S0001WXX")).toBe(false);
    expect(isValidCadastralReference("9872023-VH5797S0001W")).toBe(false);
  });
});

describe("isValidDeedUrl", () => {
  // R-INM-09, R-INM-10
  it("acepta http y https absolutas, exista o no el fichero", () => {
    expect(isValidDeedUrl("https://drive.google.com/file/d/abc")).toBe(true);
    expect(isValidDeedUrl("http://ejemplo.es/escritura.pdf")).toBe(true);
  });

  // R-INM-09
  it("rechaza otros esquemas y las URL sin esquema", () => {
    expect(isValidDeedUrl("javascript:alert(1)")).toBe(false);
    expect(isValidDeedUrl("data:text/html;base64,AAAA")).toBe(false);
    expect(isValidDeedUrl("file:///etc/passwd")).toBe(false);
    expect(isValidDeedUrl("drive.google.com/x")).toBe(false);
    expect(isValidDeedUrl("")).toBe(false);
  });
});

describe("archivado", () => {
  const active = { archivedAt: null };
  const archived = { archivedAt: new Date("2026-11-01T10:00:00Z") };

  // R-INM-11
  it("esta archivado si y solo si archivedAt tiene valor", () => {
    expect(isArchived(active)).toBe(false);
    expect(isArchived(archived)).toBe(true);
  });

  // R-INM-23
  it("un inmueble archivado no admite cambios en sus campos", () => {
    expect(canEditProperty(active)).toBe(true);
    expect(canEditProperty(archived)).toBe(false);
  });

  // R-INM-12
  it("se puede archivar un inmueble activo", () => {
    expect(canArchiveProperty({ ...active, hasCurrentOrFutureLease: false })).toEqual({ ok: true });
  });

  // R-INM-24
  it("no se puede archivar con un alquiler vigente o futuro", () => {
    expect(canArchiveProperty({ ...active, hasCurrentOrFutureLease: true })).toEqual({
      ok: false,
      reason: "active-lease",
    });
  });

  it("no se puede archivar dos veces", () => {
    expect(canArchiveProperty({ ...archived, hasCurrentOrFutureLease: false })).toEqual({
      ok: false,
      reason: "already-archived",
    });
  });

  // R-INM-22
  it("solo se desarchiva un inmueble archivado", () => {
    expect(canUnarchiveProperty(archived)).toEqual({ ok: true });
    expect(canUnarchiveProperty(active)).toEqual({ ok: false, reason: "not-archived" });
  });
});

describe("canDeleteProperty", () => {
  // R-INM-15
  it("se borra un inmueble sin contratos, alquileres ni movimientos", () => {
    expect(canDeleteProperty(NO_ASSOCIATIONS)).toEqual({ ok: true });
  });

  // R-INM-14
  it("no se borra con un contrato de servicio, un alquiler o un movimiento", () => {
    for (const key of ["serviceContracts", "leases", "transactions"] as const) {
      expect(canDeleteProperty({ ...NO_ASSOCIATIONS, [key]: 1 })).toEqual({ ok: false, reason: "has-associations" });
    }
  });

  // R-INM-16
  it("el mensaje de rechazo indica los datos asociados y que se puede archivar", () => {
    expect(DELETE_BLOCKED_MESSAGE).toContain("datos asociados");
    expect(DELETE_BLOCKED_MESSAGE).toContain("archivar");
  });
});
