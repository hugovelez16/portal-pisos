import { createLinkRegistry, createResendLimiter } from "@/domain/email-verification";
import { createIpLimiter } from "@/domain/ip-limit";

// Estado en memoria del proceso (una sola instancia de la app, sin cambios de esquema).
// Se cuelga de globalThis porque Next puede cargar este modulo mas de una vez (rutas y actions).
const globalState = globalThis as typeof globalThis & {
  __verificationState?: {
    limiter: ReturnType<typeof createResendLimiter>;
    resetLimiter: ReturnType<typeof createResendLimiter>;
    ipMailLimiter: ReturnType<typeof createIpLimiter>;
    ipTokenLimiter: ReturnType<typeof createIpLimiter>;
    registry: ReturnType<typeof createLinkRegistry>;
  };
};

function state() {
  globalState.__verificationState ??= {
    limiter: createResendLimiter(),
    resetLimiter: createResendLimiter(),
    ipMailLimiter: createIpLimiter({ max: 10 }),
    ipTokenLimiter: createIpLimiter({ max: 20 }),
    registry: createLinkRegistry(),
  };
  return globalState.__verificationState;
}

export function getResendLimiter() {
  return state().limiter;
}

/** R-USR-55: limite propio de la recuperacion de contraseña (mismo criterio que el reenvio). */
export function getResetLimiter() {
  return state().resetLimiter;
}

/** R-USR-68: 10 por hora y IP entre reenvio de verificacion y recuperacion juntos. */
export function getIpMailLimiter() {
  return state().ipMailLimiter;
}

/** R-USR-68: 20 por hora y IP para fijar la contraseña con token. */
export function getIpTokenLimiter() {
  return state().ipTokenLimiter;
}

export function getLinkRegistry() {
  return state().registry;
}
