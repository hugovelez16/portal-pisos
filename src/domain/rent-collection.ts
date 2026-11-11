/**
 * Reglas del cobro de alquiler (docs/dominio/movimiento.md, seccion "Cobro de alquiler").
 * Funciones puras: sin I/O.
 */
import type { ServiceType } from "./lease";
import { sumCents } from "./transaction";

export type LineType = "baseRent" | "passThrough";

export type CollectionLine = {
  lineType: LineType;
  amountCents: number;
  serviceType: ServiceType | null;
  sourceExpenseId: string | null;
};

export type LinesProblem =
  | "no-base-rent"
  | "multiple-base-rent"
  | "missing-service-type"
  | "base-rent-with-service"
  | "base-rent-with-source"
  | "service-not-passed-through";

/** R-MOV-38: un cobro lleva la categoria base `rent`. */
export const RENT_CATEGORY_CODE = "rent";

/**
 * R-MOV-16: una sola linea `baseRent`. R-MOV-17: la repercutida tiene `serviceType`; la renta
 * base no tiene ni `serviceType` ni `sourceExpenseId`. R-MOV-35, R-ALQ-19: el `serviceType` esta
 * en `passThroughServiceTypes` del contrato. R-MOV-33: varias lineas pueden compartir gasto.
 */
export function validateCollectionLines(
  lines: readonly CollectionLine[],
  passThroughServiceTypes: readonly string[],
): LinesProblem | null {
  const baseLines = lines.filter((line) => line.lineType === "baseRent");
  if (baseLines.length === 0) return "no-base-rent";
  if (baseLines.length > 1) return "multiple-base-rent";
  for (const line of lines) {
    if (line.lineType === "baseRent") {
      if (line.serviceType !== null) return "base-rent-with-service";
      if (line.sourceExpenseId !== null) return "base-rent-with-source";
    } else {
      if (line.serviceType === null) return "missing-service-type";
      if (!passThroughServiceTypes.includes(line.serviceType)) return "service-not-passed-through";
    }
  }
  return null;
}

/** R-MOV-18, R-MOV-08: el importe del cobro es la suma, en centimos, de sus lineas. */
export function collectionTotal(lines: readonly Pick<CollectionLine, "amountCents">[]): number {
  return sumCents(lines.map((line) => line.amountCents));
}

/** R-MOV-19: el gasto de origen es un gasto del mismo inmueble que el cobro. */
export function validateSourceExpense(
  expense: { kind: string; propertyId: string },
  collectionPropertyId: string,
): "not-an-expense" | "other-property" | null {
  if (expense.kind !== "expense") return "not-an-expense";
  if (expense.propertyId !== collectionPropertyId) return "other-property";
  return null;
}

/** R-MOV-10: el contrato enlazado es del mismo inmueble que el cobro. */
export function validateLeaseProperty(lease: { propertyId: string }, collectionPropertyId: string): "other-property" | null {
  return lease.propertyId === collectionPropertyId ? null : "other-property";
}

/** R-MOV-28: duplicar un cobro copia sus lineas sin `sourceExpenseId`. */
export function duplicateLines(lines: readonly CollectionLine[]): CollectionLine[] {
  return lines.map((line) => ({ ...line, sourceExpenseId: null }));
}

/** R-MOV-34: aviso previo al borrar un gasto que es origen de lineas; `null` si no lo es. */
export function sourceExpenseDeletionWarning(linkedLines: number): string | null {
  if (linkedLines <= 0) return null;
  const noun = linkedLines === 1 ? "1 línea de cobro enlazada" : `${linkedLines} líneas de cobro enlazadas`;
  return `Este gasto está en ${noun}. Se borrará igualmente y esas líneas quedarán sin enlace.`;
}
