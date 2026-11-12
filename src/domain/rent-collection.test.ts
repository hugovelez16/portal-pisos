import { describe, expect, it } from "vitest";
import {
  collectionTotal,
  duplicateLines,
  sourceExpenseDeletionWarning,
  validateCollectionLines,
  validateLeaseProperty,
  validateSourceExpense,
  type CollectionLine,
} from "./rent-collection";

const base: CollectionLine = { lineType: "baseRent", amountCents: 70000, serviceType: null, sourceExpenseId: null };
const light: CollectionLine = { lineType: "passThrough", amountCents: 4500, serviceType: "electricity", sourceExpenseId: null };
const water: CollectionLine = { lineType: "passThrough", amountCents: 1800, serviceType: "water", sourceExpenseId: "e1" };

describe("lineas de un cobro", () => {
  // R-MOV-16
  it("exige una sola linea de renta base", () => {
    expect(validateCollectionLines([base, light], ["electricity"])).toBeNull();
    expect(validateCollectionLines([base], [])).toBeNull();
    expect(validateCollectionLines([], [])).toBe("no-base-rent");
    expect(validateCollectionLines([light], ["electricity"])).toBe("no-base-rent");
    expect(validateCollectionLines([base, base], [])).toBe("multiple-base-rent");
  });

  // R-MOV-17
  it("una linea repercutida tiene tipo de servicio; la renta base ni tipo ni factura", () => {
    expect(validateCollectionLines([base, { ...light, serviceType: null }], ["electricity"])).toBe("missing-service-type");
    expect(validateCollectionLines([{ ...base, serviceType: "gas" }], ["gas"])).toBe("base-rent-with-service");
    expect(validateCollectionLines([{ ...base, sourceExpenseId: "e1" }], [])).toBe("base-rent-with-source");
  });

  // R-MOV-35, R-ALQ-19
  it("rechaza un tipo que el contrato no repercute", () => {
    const gas: CollectionLine = { ...light, serviceType: "gas" };
    expect(validateCollectionLines([base, gas], ["electricity"])).toBe("service-not-passed-through");
    expect(validateCollectionLines([base, gas], [])).toBe("service-not-passed-through");
    expect(validateCollectionLines([base, gas], ["gas", "electricity"])).toBeNull();
  });

  // R-MOV-33
  it("un mismo gasto puede ser origen de varias lineas", () => {
    expect(validateCollectionLines([base, water, { ...water, amountCents: 1800 }], ["water"])).toBeNull();
  });
});

describe("importe del cobro", () => {
  // R-MOV-18, R-MOV-08
  it("es la suma exacta de las lineas en centimos", () => {
    expect(collectionTotal([base, light])).toBe(74500);
    expect(collectionTotal([{ ...base, amountCents: 10 }, { ...light, amountCents: 20 }])).toBe(30);
  });
});

describe("gasto de origen", () => {
  // R-MOV-19
  it("es un gasto del mismo inmueble que el cobro", () => {
    expect(validateSourceExpense({ kind: "expense", propertyId: "p1" }, "p1")).toBeNull();
    expect(validateSourceExpense({ kind: "income", propertyId: "p1" }, "p1")).toBe("not-an-expense");
    expect(validateSourceExpense({ kind: "expense", propertyId: "p2" }, "p1")).toBe("other-property");
  });
});

describe("contrato del cobro", () => {
  // R-MOV-10
  it("es del mismo inmueble que el cobro", () => {
    expect(validateLeaseProperty({ propertyId: "p1" }, "p1")).toBeNull();
    expect(validateLeaseProperty({ propertyId: "p2" }, "p1")).toBe("other-property");
  });
});

describe("duplicar un cobro", () => {
  // R-MOV-28
  it("copia las lineas sin sourceExpenseId", () => {
    const copy = duplicateLines([base, light, water]);
    expect(copy).toHaveLength(3);
    expect(copy.every((line) => line.sourceExpenseId === null)).toBe(true);
    expect(copy.map((line) => line.amountCents)).toEqual([70000, 4500, 1800]);
    expect(copy.map((line) => line.serviceType)).toEqual([null, "electricity", "water"]);
  });
});

describe("borrar un gasto de origen", () => {
  // R-MOV-34
  it("sin lineas enlazadas no avisa", () => {
    expect(sourceExpenseDeletionWarning(0)).toBeNull();
  });
  it("con lineas enlazadas avisa de cuantas quedan sin enlace", () => {
    expect(sourceExpenseDeletionWarning(1)).toContain("1 línea");
    expect(sourceExpenseDeletionWarning(2)).toContain("2 líneas");
    expect(sourceExpenseDeletionWarning(2)).toContain("sin enlace");
  });
});
