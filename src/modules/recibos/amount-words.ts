const SMALL = [
  "cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce", "trece",
  "catorce", "quince", "dieciséis", "diecisiete", "dieciocho", "diecinueve", "veinte", "veintiuno", "veintidós",
  "veintitrés", "veinticuatro", "veinticinco", "veintiséis", "veintisiete", "veintiocho", "veintinueve",
];
const TENS = ["", "", "", "treinta", "cuarenta", "cincuenta", "sesenta", "setenta", "ochenta", "noventa"];
const HUNDREDS = ["", "ciento", "doscientos", "trescientos", "cuatrocientos", "quinientos", "seiscientos", "setecientos", "ochocientos", "novecientos"];

/** De 1 a 999, con "uno" al final cuando toca. */
function belowThousand(n: number): string {
  if (n === 100) return "cien";
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  const parts: string[] = [];
  if (hundreds > 0) parts.push(HUNDREDS[hundreds] ?? "");
  if (rest > 0) {
    if (rest < 30) parts.push(SMALL[rest] ?? "");
    else {
      const ten = TENS[Math.floor(rest / 10)] ?? "";
      parts.push(rest % 10 === 0 ? ten : `${ten} y ${SMALL[rest % 10]}`);
    }
  }
  return parts.join(" ");
}

/** "uno" -> "un" y "veintiuno" -> "veintiún" delante de un sustantivo o de "mil". */
function apocope(words: string): string {
  return words.replace(/veintiuno$/, "veintiún").replace(/uno$/, "un");
}

function toWords(n: number): string {
  if (n === 0) return "cero";
  const millions = Math.floor(n / 1_000_000);
  const thousands = Math.floor((n % 1_000_000) / 1000);
  const rest = n % 1000;
  const parts: string[] = [];
  if (millions > 0) parts.push(millions === 1 ? "un millón" : `${apocope(belowThousand(millions))} millones`);
  if (thousands > 0) parts.push(thousands === 1 ? "mil" : `${apocope(belowThousand(thousands))} mil`);
  if (rest > 0) parts.push(belowThousand(rest));
  return parts.join(" ");
}

/**
 * R-RCB-23: importe en letra a partir de `amount` en centimos. 80000 da "ochocientos euros" y 1250
 * da "doce euros con cincuenta céntimos". Admite hasta 999.999.999 euros.
 */
export function amountInWords(cents: number): string {
  const euros = Math.floor(cents / 100);
  const rest = cents % 100;
  const noun = euros === 1 ? "euro" : euros > 0 && euros % 1_000_000 === 0 ? "de euros" : "euros";
  const parts = [`${apocope(toWords(euros))} ${noun}`];
  if (rest > 0) parts.push(`${apocope(toWords(rest))} ${rest === 1 ? "céntimo" : "céntimos"}`);
  return parts.join(" con ");
}
