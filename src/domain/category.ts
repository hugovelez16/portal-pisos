/**
 * Reglas de Categoria (docs/dominio/categoria.md). Funciones puras: sin I/O.
 */

export type Kind = "income" | "expense";

export type BaseCategory = { code: string; name: string; kind: Kind };

/** R-MOV-22: lista base, comun a todos los usuarios. Los nombres son los de la UI. */
export const BASE_CATEGORIES: readonly BaseCategory[] = [
  { code: "electricity", name: "Luz", kind: "expense" },
  { code: "water", name: "Agua", kind: "expense" },
  { code: "gas", name: "Gas", kind: "expense" },
  { code: "community", name: "Comunidad", kind: "expense" },
  { code: "insurance", name: "Seguro", kind: "expense" },
  { code: "propertyTax", name: "IBI", kind: "expense" },
  // R-MOV-25: la hipoteca es un gasto; no se modela el prestamo.
  { code: "mortgage", name: "Hipoteca", kind: "expense" },
  { code: "repairs", name: "Reparaciones", kind: "expense" },
  { code: "cleaning", name: "Limpieza", kind: "expense" },
  { code: "butane", name: "Butano", kind: "expense" },
  { code: "other", name: "Otros", kind: "expense" },
  { code: "rent", name: "Alquiler", kind: "income" },
  { code: "passThrough", name: "Suministros repercutidos", kind: "income" },
  { code: "deposit", name: "Fianza", kind: "income" },
  { code: "otherIncome", name: "Otros ingresos", kind: "income" },
];

/** R-MOV-24: sin espacios al principio ni al final. */
export function normalizeCategoryName(value: string): string {
  return value.trim();
}

function key(name: string): string {
  return normalizeCategoryName(name).toLocaleLowerCase("es");
}

/**
 * R-MOV-24, R-MOV-39: obligatorio, unico entre las propias del usuario sin distinguir
 * mayusculas y distinto del nombre de toda categoria base. `otherNames` son los nombres
 * de las demas categorias propias del usuario (sin la que se renombra, R-MOV-40).
 */
export function validateOwnCategoryName(
  name: string,
  otherNames: readonly string[],
): { ok: true } | { ok: false; reason: "empty" | "duplicate" | "base-name" } {
  if (normalizeCategoryName(name) === "") return { ok: false, reason: "empty" };
  const wanted = key(name);
  if (BASE_CATEGORIES.some((base) => key(base.name) === wanted)) return { ok: false, reason: "base-name" };
  if (otherNames.some((other) => key(other) === wanted)) return { ok: false, reason: "duplicate" };
  return { ok: true };
}

/** R-MOV-37: un movimiento solo usa una categoria de su mismo tipo. */
export function categoryMatchesKind(categoryKind: Kind, transactionKind: Kind): boolean {
  return categoryKind === transactionKind;
}

/** R-MOV-41: sin movimientos se borra; con movimientos se archiva. */
export function decideCategoryRemoval(transactionCount: number): "delete" | "archive" {
  return transactionCount === 0 ? "delete" : "archive";
}
