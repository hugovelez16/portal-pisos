/** R-USR-56: el enlace de recuperacion caduca a 1 hora de enviarse. */
export const RESET_LINK_TTL_SECONDS = 60 * 60;

export type ResetLinkState = "valido" | "caducado" | "usado-o-no-valido";

/**
 * R-USR-56, R-USR-57: decide si un enlace de recuperacion sirve.
 * `expiresAt` es null si no hay registro: el enlace ya se uso (se consume al guardar) o nunca existio.
 */
export function classifyResetLink(input: { expiresAt: Date | null; now: Date }): ResetLinkState {
  if (!input.expiresAt) return "usado-o-no-valido";
  return input.expiresAt.getTime() < input.now.getTime() ? "caducado" : "valido";
}
