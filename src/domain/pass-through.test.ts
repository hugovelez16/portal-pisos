import { describe, expect, it } from "vitest";
import { summarizePassThrough } from "./pass-through";

describe("summarizePassThrough", () => {
  // R-MOV-45, R-MOV-46: gasto de luz citado por una linea de 40 (el gasto es 52).
  it("suma lo repercutido por gasto y recoge su cobro", () => {
    const result = summarizePassThrough([{ expenseId: "e1", collectionId: "c1", amountCents: 4000 }]);
    expect(result.get("e1")).toEqual({ amountCents: 4000, collectionIds: ["c1"] });
  });

  // R-MOV-33, R-MOV-46: una factura bimestral repercutida en dos cobros; un cobro con dos lineas cuenta una vez.
  it("junta varios cobros del mismo gasto sin repetir ninguno", () => {
    const result = summarizePassThrough([
      { expenseId: "e1", collectionId: "c1", amountCents: 1000 },
      { expenseId: "e1", collectionId: "c1", amountCents: 500 },
      { expenseId: "e1", collectionId: "c2", amountCents: 2000 },
      { expenseId: "e2", collectionId: "c3", amountCents: 700 },
    ]);
    expect(result.get("e1")).toEqual({ amountCents: 3500, collectionIds: ["c1", "c2"] });
    expect(result.get("e2")).toEqual({ amountCents: 700, collectionIds: ["c3"] });
  });

  // R-MOV-45: sin lineas que lo citen, el gasto no esta repercutido.
  it("no incluye gastos sin lineas", () => {
    expect(summarizePassThrough([]).size).toBe(0);
  });
});
