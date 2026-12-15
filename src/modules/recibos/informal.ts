import { isValidDate, parseAmountToCents } from "@/domain/transaction";

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/** Suministro repercutido con su nombre y el genero de "repercutido/a" (R-RCB-06). */
const PASS_THROUGH_NAMES: Record<string, { name: string; feminine: boolean }> = {
  water: { name: "agua", feminine: true },
  electricity: { name: "luz", feminine: true },
  gas: { name: "gas", feminine: false },
  tv: { name: "TV", feminine: true },
  internet: { name: "internet", feminine: false },
  insurance: { name: "seguro", feminine: false },
  community: { name: "comunidad", feminine: true },
  propertyTax: { name: "IBI", feminine: false },
  other: { name: "otros", feminine: false },
};

export type SubjectLine = { lineType: string; serviceType: string | null };

/**
 * R-RCB-06: asunto propuesto a partir de las lineas del cobro. La linea `baseRent` da "Renta <mes> <anio>"
 * y cada `passThrough` anade "+ <servicio> repercutido" (R-MOV-16). `date` es `AAAA-MM-DD`.
 */
export function proposeSubject(date: string, lines: readonly SubjectLine[]): string {
  const [year, month] = date.split("-");
  const parts = [`Renta ${MONTHS[Number(month) - 1] ?? ""} ${year}`.replace("  ", " ").trim()];
  for (const line of lines) {
    if (line.lineType !== "passThrough") continue;
    const info = line.serviceType ? PASS_THROUGH_NAMES[line.serviceType] : undefined;
    parts.push(info ? `+ ${info.name} repercutid${info.feminine ? "a" : "o"}` : "+ suministro repercutido");
  }
  return parts.join(" ");
}

export type InformalReceipt = { date: string; amountCents: number; subject: string; payer: string; issuer: string };
export type InformalField = "fecha" | "importe" | "asunto" | "paga" | "cobra";
export type InformalParseResult = { ok: true; value: InformalReceipt } | { ok: false; errors: Partial<Record<InformalField, string>> };

/** R-RCB-07, R-RCB-11: valida los campos del recibo informal; no se guarda nada (R-RCB-09). */
export function parseInformalReceipt(input: Partial<Record<InformalField, string | undefined>>): InformalParseResult {
  const errors: Partial<Record<InformalField, string>> = {};
  const date = (input.fecha ?? "").trim();
  if (!isValidDate(date)) errors.fecha = "Indica una fecha válida";
  const amountCents = parseAmountToCents(input.importe ?? "");
  if (amountCents === null) errors.importe = "El importe debe ser mayor que 0 y con 2 decimales como máximo";
  const subject = (input.asunto ?? "").trim();
  if (!subject) errors.asunto = "Indica el asunto";
  const payer = (input.paga ?? "").trim();
  if (!payer) errors.paga = "Indica quién paga";
  const issuer = (input.cobra ?? "").trim();
  if (!issuer) errors.cobra = "Indica quién cobra";
  if (Object.keys(errors).length > 0 || amountCents === null) return { ok: false, errors };
  return { ok: true, value: { date, amountCents, subject, payer, issuer } };
}
