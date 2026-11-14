import { describe, expect, it } from "vitest";
import { z } from "zod";
import { propertySchema } from "./schema";

const VALID = {
  alias: "Piso Centro",
  streetType: "Calle",
  streetName: "Mayor",
  streetNumber: "12",
  postalCode: "28013",
  municipality: "Madrid",
  province: "Madrid",
};

function fieldErrors(input: Record<string, unknown>) {
  const result = propertySchema.safeParse(input);
  if (result.success) return {};
  return z.flattenError(result.error).fieldErrors as Record<string, string[] | undefined>;
}

describe("propertySchema", () => {
  it("acepta los datos minimos y deja los opcionales sin valor", () => {
    const result = propertySchema.parse(VALID);
    expect(result.block).toBeNull();
    expect(result.cadastralReference).toBeNull();
    expect(result.links).toEqual([]);
    expect(result.notes).toBeNull();
  });

  // R-INM-06
  it("rechaza un obligatorio vacio o de solo espacios", () => {
    for (const key of Object.keys(VALID)) {
      expect(fieldErrors({ ...VALID, [key]: "   " })[key]).toBeDefined();
    }
  });

  // R-INM-07
  it("guarda los textos sin espacios al principio ni al final", () => {
    expect(propertySchema.parse({ ...VALID, alias: "  Piso Centro  " }).alias).toBe("Piso Centro");
  });

  // R-INM-08
  it("guarda un opcional de solo espacios como sin valor", () => {
    expect(propertySchema.parse({ ...VALID, notes: "  " }).notes).toBeNull();
  });

  // R-INM-17
  it("rechaza un codigo postal que no tiene 5 digitos", () => {
    expect(fieldErrors({ ...VALID, postalCode: "2800" }).postalCode).toBeDefined();
    expect(fieldErrors({ ...VALID, postalCode: "28A01" }).postalCode).toBeDefined();
  });

  // R-INM-18
  it("acepta un numero de via como texto", () => {
    expect(propertySchema.parse({ ...VALID, streetNumber: "s/n" }).streetNumber).toBe("s/n");
    expect(propertySchema.parse({ ...VALID, streetNumber: "12 bis" }).streetNumber).toBe("12 bis");
  });

  // R-INM-19
  it("normaliza la referencia catastral y rechaza la que no tiene 20 caracteres", () => {
    expect(propertySchema.parse({ ...VALID, cadastralReference: "9872023 vh5797s 0001 wx" }).cadastralReference).toBe(
      "9872023VH5797S0001WX",
    );
    expect(fieldErrors({ ...VALID, cadastralReference: "9872023VH5797S0001W" }).cadastralReference).toBeDefined();
    expect(fieldErrors({ ...VALID, cadastralReference: "9872023-VH5797S0001W" }).cadastralReference).toBeDefined();
  });

  // R-INM-09
  it("rechaza un enlace que no sea http o https", () => {
    const links = (url: string) => JSON.stringify([{ name: "Escritura", url }]);
    expect(fieldErrors({ ...VALID, links: links("javascript:alert(1)") }).links).toBeDefined();
    expect(fieldErrors({ ...VALID, links: links("drive.google.com/x") }).links).toBeDefined();
    expect(propertySchema.parse({ ...VALID, links: links("https://drive.google.com/x") }).links).toEqual([
      { name: "Escritura", url: "https://drive.google.com/x" },
    ]);
  });

  // R-INM-02, R-INM-03
  it("ignora un owner_id que llegue en la peticion", () => {
    const result = propertySchema.parse({ ...VALID, ownerId: "otro", owner_id: "otro", id: "otro" });
    expect(result).not.toHaveProperty("ownerId");
    expect(result).not.toHaveProperty("owner_id");
    expect(result).not.toHaveProperty("id");
  });

  // R-INM-21
  it("no exige que la direccion sea unica", () => {
    expect(propertySchema.safeParse(VALID).success).toBe(true);
    expect(propertySchema.safeParse({ ...VALID, alias: "Otro piso" }).success).toBe(true);
  });

  // R-INM-28
  it("rechaza un tipo de via fuera de la lista si no es Otro", () => {
    expect(fieldErrors({ ...VALID, streetType: "Cale" }).streetType).toBeDefined();
  });

  // R-INM-28
  it("con Otro exige el texto y lo guarda como tipo de via", () => {
    expect(fieldErrors({ ...VALID, streetType: "Otro" }).streetTypeOther).toBeDefined();
    expect(fieldErrors({ ...VALID, streetType: "Otro", streetTypeOther: "   " }).streetTypeOther).toBeDefined();
    const ok = propertySchema.parse({ ...VALID, streetType: "Otro", streetTypeOther: "  Corrala " });
    expect(ok.streetType).toBe("Corrala");
    expect("streetTypeOther" in ok).toBe(false);
  });

  // R-INM-28
  it("un tipo de la lista ignora el texto de Otro", () => {
    expect(propertySchema.parse({ ...VALID, streetType: "Plaza", streetTypeOther: "Corrala" }).streetType).toBe("Plaza");
  });
});
