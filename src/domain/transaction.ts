/**
 * Reglas de Movimiento (docs/dominio/movimiento.md). Funciones puras: sin I/O.
 */
import { canEditProperty } from "./property";

export { normalizeOptionalText } from "./property";

/**
 * R-MOV-07, R-MOV-08: importe en EUR mayor que 0 y con 2 decimales como maximo, a centimos
 * enteros. Admite coma o punto decimal. Devuelve `null` si no es valido.
 */
export function parseAmountToCents(value: string): number | null {
  const match = /^([0-9]+)(?:[.,]([0-9]{1,2}))?$/.exec(value.trim());
  if (!match) return null;
  const cents = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
}

/** R-MOV-08: las sumas se hacen en centimos enteros. */
export function sumCents(values: readonly number[]): number {
  return values.reduce((total, cents) => total + cents, 0);
}

/** "1.234,50 €": agrupacion de miles con punto, sin depender del locale del runtime. */
export function formatCents(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  const euros = String(Math.floor(abs / 100)).replace(/\B(?=([0-9]{3})+$)/g, ".");
  return `${sign}${euros},${String(abs % 100).padStart(2, "0")} €`;
}

/** Importe en el formato del formulario: "52,50". */
export function centsToInput(cents: number): string {
  return `${Math.floor(cents / 100)},${String(cents % 100).padStart(2, "0")}`;
}

/** R-MOV-05: fecha `AAAA-MM-DD` existente; se admiten fechas futuras. */
export function isValidDate(value: string): boolean {
  const match = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(value);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/** R-MOV-12: URL absoluta con esquema http o https; no se comprueba el contenido. */
export function isValidReceiptUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/** R-MOV-14: los movimientos de un inmueble archivado estan en solo lectura (R-INM-23). */
export function canModifyTransactions(property: { archivedAt: Date | null }): boolean {
  return canEditProperty(property);
}
