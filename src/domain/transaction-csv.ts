/**
 * R-MOV-32: columnas y formato de la exportacion CSV de movimientos. Funciones puras.
 */
import { centsToCsvAmount, toCsv } from "./csv";
import { linksToCsvText, type DocLink } from "./links";

export const TRANSACTION_CSV_HEADER = [
  "fecha",
  "inmueble",
  "tipo",
  "categoría",
  "importe",
  "contrato enlazado",
  "enlaces",
  "notas",
] as const;

export type TransactionCsvRow = {
  date: string;
  propertyAlias: string;
  kind: string;
  categoryName: string;
  amountCents: number;
  contractLabel: string | null;
  links: DocLink[];
  notes: string | null;
};

const KIND_TEXT: Record<string, string> = { expense: "Gasto", income: "Ingreso" };

/** R-MOV-32: una fila por movimiento, en el orden que reciba. */
export function transactionsToCsv(rows: readonly TransactionCsvRow[]): string {
  return toCsv(
    TRANSACTION_CSV_HEADER,
    rows.map((row) => [
      { raw: row.date },
      row.propertyAlias,
      KIND_TEXT[row.kind] ?? row.kind,
      row.categoryName,
      { raw: centsToCsvAmount(row.amountCents) },
      row.contractLabel,
      linksToCsvText(row.links),
      row.notes,
    ]),
  );
}

/** Nombre del fichero descargado; `today` es `AAAA-MM-DD`. */
export function exportFileName(today: string): string {
  return `movimientos-${today}.csv`;
}
