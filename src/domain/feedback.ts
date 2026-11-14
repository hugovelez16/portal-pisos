/** R-COM-01 */
export const FEEDBACK_KINDS = ["bug", "improvement", "question"] as const;
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number];

/** R-COM-02 */
export const FEEDBACK_SECTIONS = [
  "panel",
  "properties",
  "transactions",
  "summary",
  "tenants",
  "service_contracts",
  "contacts",
  "settings",
  "access",
  "general",
] as const;
export type FeedbackSection = (typeof FEEDBACK_SECTIONS)[number];

/** R-COM-03 */
export const FEEDBACK_MIN_LENGTH = 10;
export const FEEDBACK_MAX_LENGTH = 2000;

/** R-COM-06: como maximo 10 comentarios por usuario en los 60 minutos anteriores. */
export const FEEDBACK_RATE_LIMIT = 10;
export const FEEDBACK_RATE_WINDOW_MS = 60 * 60 * 1000;

/** R-COM-11 */
const MAX_PATH_LENGTH = 200;

/** R-COM-01: `null` si el valor no es un tipo valido. */
export function parseFeedbackKind(raw: unknown): FeedbackKind | null {
  return FEEDBACK_KINDS.find((kind) => kind === raw) ?? null;
}

/** R-COM-02: `null` si el valor no es una seccion valida. */
export function parseFeedbackSection(raw: unknown): FeedbackSection | null {
  return FEEDBACK_SECTIONS.find((section) => section === raw) ?? null;
}

/** R-COM-03: texto recortado de 10 a 2000 caracteres, o `null` si no cumple. */
export function validateFeedbackMessage(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const message = raw.trim();
  return message.length >= FEEDBACK_MIN_LENGTH && message.length <= FEEDBACK_MAX_LENGTH ? message : null;
}

const SECTION_BY_PREFIX: readonly (readonly [string, FeedbackSection])[] = [
  ["/panel", "panel"],
  ["/inmuebles", "properties"],
  ["/movimientos", "transactions"],
  ["/resumen", "summary"],
  ["/inquilinos", "tenants"],
  ["/contactos", "contacts"],
  ["/ajustes", "settings"],
  ["/login", "access"],
  ["/registro", "access"],
  ["/verificar", "access"],
];

/** R-COM-05: seccion por defecto segun la ruta desde la que se abre el formulario. */
export function sectionFromPath(path: string): FeedbackSection {
  const pathname = path.split(/[?#]/)[0] ?? "";
  for (const [prefix, section] of SECTION_BY_PREFIX) {
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) return section;
  }
  return "general";
}

/** R-COM-11: ruta interna recortada a 200 caracteres; si no empieza por una barra simple, `/`. */
export function normalizeFeedbackPath(raw: unknown): string {
  if (typeof raw !== "string" || !raw.startsWith("/") || raw.startsWith("//")) return "/";
  return raw.slice(0, MAX_PATH_LENGTH);
}

/** R-COM-13: enlace `mailto:` para responder una pregunta al email de la cuenta, con el asunto prellenado. */
export function replyMailto(email: string, message: string): string {
  const excerpt = message.replace(/\s+/g, " ").slice(0, 60).trim();
  const subject = `Re: tu pregunta en portal-pisos (${excerpt})`;
  return `mailto:${email}?subject=${encodeURIComponent(subject)}`;
}

/** R-COM-06: con 10 comentarios ya enviados en la ventana, el siguiente se rechaza. */
export function isFeedbackRateLimited(sentInWindow: number): boolean {
  return sentInWindow >= FEEDBACK_RATE_LIMIT;
}

/** R-COM-06: inicio de la ventana de 60 minutos que termina en `now`. */
export function feedbackRateWindowStart(now: Date): Date {
  return new Date(now.getTime() - FEEDBACK_RATE_WINDOW_MS);
}
