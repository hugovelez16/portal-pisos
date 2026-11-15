import { isValidDate, parseAmountToCents } from "@/domain/transaction";

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/** Mas de 999.999.999 euros no se puede escribir en letra (R-RCB-23). */
const MAX_CENTS = 99_999_999_999;

/** R-RCB-14: el siguiente numero es el maximo actual del usuario mas 1, o 1 si no tiene recibos. */
export function nextReceiptNumber(max: number | null): number {
  return (max ?? 0) + 1;
}

/** R-RCB-14, R-RCB-22: `R-0001`. */
export function formatReceiptNumber(number: number): string {
  return `R-${String(number).padStart(4, "0")}`;
}

/** R-RCB-05: periodo propuesto desde la fecha del cobro (`AAAA-MM-DD`), por ejemplo "Noviembre 2026". */
export function proposePeriod(date: string): string {
  const [year, month] = date.split("-");
  const name = MONTHS[Number(month) - 1] ?? "";
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${year}`.trim();
}

export type Issuer = { issuerName: string; issuerId: string; issuerAddress: string };

/** Datos para recibos del formulario de Ajustes: recortados; los vacios se guardan y bloquean la emision (R-RCB-12). */
export function parseIssuer(input: { nombre?: string | undefined; nif?: string | undefined; domicilio?: string | undefined }): Issuer {
  return {
    issuerName: (input.nombre ?? "").trim().slice(0, 200),
    issuerId: (input.nif ?? "").trim().slice(0, 40),
    issuerAddress: (input.domicilio ?? "").trim().slice(0, 300),
  };
}

/** R-RCB-12: hacen falta los tres datos para emitir un recibo formal. */
export function isIssuerComplete(issuer: Issuer | null): issuer is Issuer {
  return issuer !== null && issuer.issuerName !== "" && issuer.issuerId !== "" && issuer.issuerAddress !== "";
}

export type FormalField = "fecha" | "periodo" | "importe" | "concepto" | "paga" | "nifs" | "inmueble";
export type FormalReceiptInput = {
  issueDate: string;
  period: string;
  amountCents: number;
  concept: string;
  payerNames: string;
  payerIds: string | null;
  propertyAddress: string;
};
export type FormalParseResult = { ok: true; value: FormalReceiptInput } | { ok: false; errors: Partial<Record<FormalField, string>> };

/** R-RCB-13, R-RCB-16: valida el formulario del recibo formal. Los NIF de los pagadores son opcionales. */
export function parseFormalReceipt(input: Partial<Record<FormalField, string | undefined>>): FormalParseResult {
  const errors: Partial<Record<FormalField, string>> = {};
  const issueDate = (input.fecha ?? "").trim();
  if (!isValidDate(issueDate)) errors.fecha = "Indica una fecha válida";
  const period = (input.periodo ?? "").trim();
  if (!period) errors.periodo = "Indica el periodo";
  const amountCents = parseAmountToCents(input.importe ?? "");
  if (amountCents === null || amountCents > MAX_CENTS) errors.importe = "El importe debe ser mayor que 0 y con 2 decimales como máximo";
  const concept = (input.concepto ?? "").trim();
  if (!concept) errors.concepto = "Indica el concepto";
  const payerNames = (input.paga ?? "").trim();
  if (!payerNames) errors.paga = "Indica quién paga";
  const propertyAddress = (input.inmueble ?? "").trim();
  if (!propertyAddress) errors.inmueble = "Indica el inmueble";
  if (Object.keys(errors).length > 0 || amountCents === null) return { ok: false, errors };
  const payerIds = (input.nifs ?? "").trim();
  return { ok: true, value: { issueDate, period, amountCents, concept, payerNames, payerIds: payerIds || null, propertyAddress } };
}
