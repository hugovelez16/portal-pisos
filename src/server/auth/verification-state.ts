import { createLinkRegistry, createResendLimiter } from "@/domain/email-verification";

// Estado en memoria del proceso (una sola instancia de la app, sin cambios de esquema).
// Se cuelga de globalThis porque Next puede cargar este modulo mas de una vez (rutas y actions).
const globalState = globalThis as typeof globalThis & {
  __verificationState?: {
    limiter: ReturnType<typeof createResendLimiter>;
    resetLimiter: ReturnType<typeof createResendLimiter>;
    registry: ReturnType<typeof createLinkRegistry>;
  };
};

function state() {
  globalState.__verificationState ??= { limiter: createResendLimiter(), resetLimiter: createResendLimiter(), registry: createLinkRegistry() };
  return globalState.__verificationState;
}

export function getResendLimiter() {
  return state().limiter;
}

/** R-USR-55: limite propio de la recuperacion de contraseña (mismo criterio que el reenvio). */
export function getResetLimiter() {
  return state().resetLimiter;
}

export function getLinkRegistry() {
  return state().registry;
}
