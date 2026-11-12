import { createLinkRegistry, createResendLimiter } from "@/domain/email-verification";

// Estado en memoria del proceso (una sola instancia de la app, sin cambios de esquema).
// Se cuelga de globalThis porque Next puede cargar este modulo mas de una vez (rutas y actions).
const globalState = globalThis as typeof globalThis & {
  __verificationState?: { limiter: ReturnType<typeof createResendLimiter>; registry: ReturnType<typeof createLinkRegistry> };
};

function state() {
  globalState.__verificationState ??= { limiter: createResendLimiter(), registry: createLinkRegistry() };
  return globalState.__verificationState;
}

export function getResendLimiter() {
  return state().limiter;
}

export function getLinkRegistry() {
  return state().registry;
}
