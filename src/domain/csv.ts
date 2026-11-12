/**
 * Formato CSV de la app (R-MOV-32, reutilizado por R-USR-45): separador `;`, coma decimal,
 * UTF-8 con BOM y filas terminadas en CRLF. Funciones puras: sin I/O.
 */

export const BOM = "﻿";
export const SEPARATOR = ";";
const EOL = "\r\n";

/** Celda ya formateada por el codigo (por ejemplo un importe): no se neutraliza. */
export type RawCell = { raw: string };
export type CsvCell = string | null | undefined | RawCell;

/** R-MOV-32: centimos a texto con coma decimal y sin separador de miles ("1234,50"). */
export function centsToCsvAmount(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  return `${sign}${Math.floor(abs / 100)},${String(abs % 100).padStart(2, "0")}`;
}

const FORMULA_START = /^[=+\-@\t\r]/;

function quoteIfNeeded(text: string): string {
  return /[;"\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/**
 * Escapa una celda. Un texto que empieza por `=`, `+`, `-`, `@`, tabulador o retorno se prefija
 * con `'` para que una hoja de calculo no lo evalue como formula. Con `raw` solo se escapa.
 */
export function csvCell(value: string | null | undefined, options: { raw?: boolean } = {}): string {
  if (value === null || value === undefined || value === "") return "";
  const text = !options.raw && FORMULA_START.test(value) ? `'${value}` : value;
  return quoteIfNeeded(text);
}

/** Cabecera y filas a un CSV completo, con BOM. */
export function toCsv(header: readonly string[], rows: readonly (readonly CsvCell[])[]): string {
  const line = (cells: readonly CsvCell[]) =>
    cells
      .map((cell) => (typeof cell === "object" && cell !== null ? csvCell(cell.raw, { raw: true }) : csvCell(cell)))
      .join(SEPARATOR);
  const header_ = header.map((cell) => csvCell(cell, { raw: true }));
  return BOM + [header_.join(SEPARATOR), ...rows.map(line)].map((l) => l + EOL).join("");
}
