import { PURGE_INTERVAL_MS } from "@/domain/account-deletion";

type PurgeOptions = {
  purge: () => Promise<number>;
  log?: (message: string) => void;
  error?: (message: string) => void;
};

/**
 * R-USR-42: ejecuta la purga al arrancar y despues cada hora. Un fallo se registra y no corta la
 * tarea. El log solo lleva el numero de cuentas, nunca emails. Devuelve una funcion para pararla.
 */
export function startAccountPurge({ purge, log = console.info, error = console.error }: PurgeOptions): () => void {
  const run = async () => {
    try {
      const count = await purge();
      log(`[INFO] purga de cuentas: ${count} ${count === 1 ? "cuenta borrada" : "cuentas borradas"}`);
    } catch (cause) {
      error(`[ERROR] purga de cuentas fallida: ${cause instanceof Error ? cause.message : String(cause)}`);
    }
  };
  const first = setTimeout(run, 0);
  const timer = setInterval(run, PURGE_INTERVAL_MS);
  // No mantiene vivo el proceso por si solo.
  timer.unref?.();
  return () => {
    clearTimeout(first);
    clearInterval(timer);
  };
}

const STARTED = Symbol.for("portal-pisos.account-purge");

/**
 * R-USR-42: arranca la purga contra la base de la app, una sola vez por proceso (tambien con
 * recargas en desarrollo). Basta con una instancia de la app.
 */
export function startScheduledAccountPurge(): void {
  const registry = globalThis as typeof globalThis & { [STARTED]?: boolean };
  if (registry[STARTED]) return;
  registry[STARTED] = true;
  startAccountPurge({
    purge: async () => {
      const [{ getDb }, { purgeDueAccounts }] = await Promise.all([import("@/server/db/client"), import("./account-deletion")]);
      return purgeDueAccounts(getDb(), new Date());
    },
  });
}
