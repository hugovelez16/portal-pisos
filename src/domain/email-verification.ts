/** R-USR-48: el enlace de verificacion caduca a las 24 horas de enviarse. */
export const VERIFICATION_LINK_TTL_SECONDS = 24 * 60 * 60;

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const MAX_PER_MINUTE = 1;
const MAX_PER_HOUR = 5;

/** R-USR-03: el email se compara en minusculas y sin espacios. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export type ResendDecision = { allowed: boolean };

/**
 * R-USR-50: 1 reenvio por minuto y 5 por hora para cada email, exista o no la cuenta.
 * El estado vive en memoria (una sola instancia de la app). Un intento rechazado no cuenta.
 */
export function createResendLimiter() {
  const sent = new Map<string, number[]>();

  return {
    attempt(email: string, now: number): ResendDecision {
      const key = normalizeEmail(email);
      const recent = (sent.get(key) ?? []).filter((at) => now - at < HOUR_MS);
      const lastMinute = recent.filter((at) => now - at < MINUTE_MS).length;
      if (lastMinute >= MAX_PER_MINUTE || recent.length >= MAX_PER_HOUR) {
        sent.set(key, recent);
        return { allowed: false };
      }
      sent.set(key, [...recent, now]);
      return { allowed: true };
    },
  };
}

/**
 * R-USR-52: cada reenvio invalida el enlace anterior; solo el ultimo verifica.
 * Sin registro para el email (p. ej. tras reiniciar la app) se acepta el enlace firmado.
 */
export function createLinkRegistry() {
  const latest = new Map<string, string>();

  return {
    issue(email: string, token: string): void {
      latest.set(normalizeEmail(email), token);
    },
    isCurrent(email: string, token: string): boolean {
      const current = latest.get(normalizeEmail(email));
      return current === undefined || current === token;
    },
  };
}

export type LinkState = "valido" | "usado" | "sustituido" | "no-valido";

/** R-USR-53: un enlace ya usado o sustituido no verifica y muestra su motivo. */
export function classifyVerificationLink(input: {
  accountExists: boolean;
  accountVerified: boolean;
  isCurrent: boolean;
}): LinkState {
  if (!input.accountExists) return "no-valido";
  if (input.accountVerified) return "usado";
  if (!input.isCurrent) return "sustituido";
  return "valido";
}
