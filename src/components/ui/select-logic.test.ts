import { describe, expect, it } from "vitest";
import { filterOptions, firstEnabled, moveActive, typeahead, type SelectOption } from "./select-logic";

const OPTIONS: SelectOption[] = [
  { value: "calle", label: "Calle" },
  { value: "avenida", label: "Avenida" },
  { value: "x", label: "Bloqueada", disabled: true },
  { value: "travesia", label: "Travesía" },
];

describe("select-logic", () => {
  it("filtra sin distinguir tildes ni mayusculas", () => {
    expect(filterOptions(OPTIONS, "TRAVESIA").map((o) => o.value)).toEqual(["travesia"]);
    expect(filterOptions(OPTIONS, "  ")).toHaveLength(4);
    expect(filterOptions(OPTIONS, "zzz")).toEqual([]);
  });

  it("se mueve saltando deshabilitadas y sin dar la vuelta", () => {
    expect(moveActive(OPTIONS, 1, 1)).toBe(3);
    expect(moveActive(OPTIONS, 3, -1)).toBe(1);
    expect(moveActive(OPTIONS, 3, 1)).toBe(3);
    expect(moveActive(OPTIONS, 0, -1)).toBe(0);
    expect(moveActive(OPTIONS, -1, 1)).toBe(0);
  });

  it("encuentra el primer y el ultimo habilitado", () => {
    expect(firstEnabled(OPTIONS)).toBe(0);
    expect(firstEnabled(OPTIONS, -1)).toBe(3);
    expect(firstEnabled([{ value: "a", label: "a", disabled: true }])).toBe(-1);
  });

  it("escritura rapida salta a la siguiente coincidencia", () => {
    expect(typeahead(OPTIONS, "a", 0)).toBe(1);
    expect(typeahead(OPTIONS, "t", 0)).toBe(3);
    expect(typeahead(OPTIONS, "zz", 0)).toBe(-1);
  });
});
