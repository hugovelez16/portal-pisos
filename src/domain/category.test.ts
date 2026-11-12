import { describe, expect, it } from "vitest";
import {
  BASE_CATEGORIES,
  categoryMatchesKind,
  decideCategoryRemoval,
  normalizeCategoryName,
  validateOwnCategoryName,
} from "./category";

describe("lista base", () => {
  // R-MOV-22
  it("tiene las 11 categorias de gasto y las 4 de ingreso con codigo unico", () => {
    expect(BASE_CATEGORIES.filter((c) => c.kind === "expense")).toHaveLength(11);
    expect(BASE_CATEGORIES.filter((c) => c.kind === "income")).toHaveLength(4);
    expect(new Set(BASE_CATEGORIES.map((c) => c.code)).size).toBe(15);
  });

  // R-MOV-25, R-MOV-38
  it("incluye mortgage como gasto y rent como ingreso", () => {
    expect(BASE_CATEGORIES.find((c) => c.code === "mortgage")?.kind).toBe("expense");
    expect(BASE_CATEGORIES.find((c) => c.code === "rent")?.kind).toBe("income");
  });
});

describe("nombre de categoria propia", () => {
  // R-MOV-24
  it("recorta espacios y rechaza vacio o solo espacios", () => {
    expect(normalizeCategoryName("  Jardín ")).toBe("Jardín");
    expect(validateOwnCategoryName("  ", [])).toEqual({ ok: false, reason: "empty" });
  });

  // R-MOV-39
  it("rechaza un nombre repetido sin distinguir mayusculas", () => {
    expect(validateOwnCategoryName("Jardín", ["jardín"])).toEqual({ ok: false, reason: "duplicate" });
    expect(validateOwnCategoryName("Jardín", ["Piscina"])).toEqual({ ok: true });
  });

  // R-MOV-39
  it("rechaza el nombre de una categoria base", () => {
    expect(validateOwnCategoryName("Luz", [])).toEqual({ ok: false, reason: "base-name" });
    expect(validateOwnCategoryName("  otros INGRESOS ", [])).toEqual({ ok: false, reason: "base-name" });
  });
});

describe("categoria y tipo de movimiento", () => {
  // R-MOV-37
  it("un movimiento solo usa una categoria de su mismo tipo", () => {
    expect(categoryMatchesKind("expense", "expense")).toBe(true);
    expect(categoryMatchesKind("expense", "income")).toBe(false);
  });
});

describe("borrar o archivar una categoria propia", () => {
  // R-MOV-41
  it("sin movimientos se borra; con movimientos se archiva", () => {
    expect(decideCategoryRemoval(0)).toBe("delete");
    expect(decideCategoryRemoval(3)).toBe("archive");
  });
});
