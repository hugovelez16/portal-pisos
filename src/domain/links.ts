import { isValidReceiptUrl } from "./transaction";

/** R-ENL-01 a R-ENL-03: enlace con nombre a un documento en la nube del usuario (ADR-0005). */
export type DocLink = { name: string; url: string };

export const MAX_LINKS = 10;
export const MAX_LINK_NAME = 60;
export const MAX_LINK_URL = 2048;

export const LINKS_URL_MESSAGE = "Escribe un enlace completo que empiece por http:// o https://";

export type LinksResult =
  | { ok: true; links: DocLink[] }
  | { ok: false; message: string; index?: number; field?: "name" | "url" };

/** Valida y normaliza una lista de enlaces: recorta el nombre y conserva el orden (R-ENL-02, R-ENL-06). */
export function parseLinks(input: unknown): LinksResult {
  if (!Array.isArray(input)) return { ok: false, message: "Los enlaces no son válidos" };
  // R-ENL-01
  if (input.length > MAX_LINKS) return { ok: false, message: `Como máximo ${MAX_LINKS} enlaces` };
  const links: DocLink[] = [];
  for (const [index, item] of input.entries()) {
    if (typeof item !== "object" || item === null) return { ok: false, message: "Los enlaces no son válidos", index };
    const { name, url } = item as Record<string, unknown>;
    const cleanName = typeof name === "string" ? name.trim() : "";
    const cleanUrl = typeof url === "string" ? url.trim() : "";
    // R-ENL-02
    if (cleanName.length < 1 || cleanName.length > MAX_LINK_NAME) {
      return { ok: false, index, field: "name", message: `Escribe un nombre de 1 a ${MAX_LINK_NAME} caracteres` };
    }
    // R-ENL-03, R-ENL-04: no se comprueba el contenido.
    if (cleanUrl.length > MAX_LINK_URL || !isValidReceiptUrl(cleanUrl)) {
      return { ok: false, index, field: "url", message: LINKS_URL_MESSAGE };
    }
    links.push({ name: cleanName, url: cleanUrl });
  }
  return { ok: true, links };
}

/** Lee el JSON que envía el formulario (campo oculto `links`); vacío es lista vacía. */
export function parseLinksJson(raw: string | null | undefined): LinksResult {
  if (raw === null || raw === undefined || raw.trim() === "") return { ok: true, links: [] };
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { ok: false, message: "Los enlaces no son válidos" };
  }
  return parseLinks(data);
}

/** Texto de error para un campo `links` de formulario: con índice, dice qué enlace falla. */
export function linksErrorMessage(result: Extract<LinksResult, { ok: false }>): string {
  return result.index === undefined ? result.message : `Enlace ${result.index + 1}: ${result.message}`;
}

/** Valor del campo oculto `links` de un formulario a partir de los enlaces guardados. */
export function linksToFormValue(links: DocLink[] | null | undefined): string {
  return JSON.stringify(links ?? []);
}

/** Texto de una celda CSV con todos los enlaces (R-ENL-09, R-MOV-32): `nombre: URL`, separados por ` | `. */
export function linksToCsvText(links: readonly DocLink[]): string | null {
  return links.length === 0 ? null : links.map((link) => `${link.name}: ${link.url}`).join(" | ");
}
