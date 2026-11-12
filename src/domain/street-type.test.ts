import { describe, expect, it } from "vitest";
import { OTHER_STREET_TYPE, STREET_TYPES, isListedStreetType, splitStreetType } from "./street-type";

describe("tipo de via", () => {
  // R-INM-28
  it("la lista cerrada incluye los tipos habituales y no incluye Otro", () => {
    for (const type of ["Calle", "Avenida", "Plaza", "Paseo", "Camino", "Ronda", "Travesía", "Glorieta", "Carretera"]) {
      expect(isListedStreetType(type)).toBe(true);
    }
    expect(STREET_TYPES).not.toContain(OTHER_STREET_TYPE);
    expect(isListedStreetType("Cale")).toBe(false);
  });

  // R-INM-28
  it("un valor guardado de la lista se muestra tal cual", () => {
    expect(splitStreetType("Avenida")).toEqual({ type: "Avenida", other: "" });
  });

  // R-INM-28
  it("un valor guardado fuera de la lista se muestra como Otro con su texto", () => {
    expect(splitStreetType("Corrala")).toEqual({ type: OTHER_STREET_TYPE, other: "Corrala" });
  });

  it("un valor vacio no elige nada", () => {
    expect(splitStreetType("")).toEqual({ type: "", other: "" });
  });
});
