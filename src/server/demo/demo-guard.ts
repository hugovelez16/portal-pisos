/**
 * Proteccion del seed de demo: solo se ejecuta en local o dev (issue #120). Funciones puras: sin I/O.
 */

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

/** Host de una `DATABASE_URL`, o `null` si no se puede leer. */
export function databaseHost(url: string): string | null {
  try {
    const host = new URL(url).hostname;
    return host === "" ? null : host.toLowerCase();
  } catch {
    return null;
  }
}

/**
 * Local: loopback o el nombre de un servicio de compose (sin puntos, como `postgres`). Un nombre con
 * puntos (`db.ejemplo.com`) o una IP que no sea loopback cuentan como remotos.
 */
export function isLocalHost(host: string): boolean {
  return LOOPBACK_HOSTS.has(host) || (!host.includes(".") && !host.includes(":"));
}

/** Devuelve el motivo de la negativa, o `null` si el seed puede ejecutarse. */
export function demoSeedRefusal(env: { NODE_ENV?: string; DATABASE_URL?: string }): string | null {
  if (env.NODE_ENV === "production") return "NODE_ENV=production";
  if (!env.DATABASE_URL) return "DATABASE_URL sin definir";
  const host = databaseHost(env.DATABASE_URL);
  if (host === null) return "DATABASE_URL no se puede leer";
  if (!isLocalHost(host)) return `DATABASE_URL apunta a un host no local (${host})`;
  return null;
}

export function assertDemoSeedAllowed(env: { NODE_ENV?: string; DATABASE_URL?: string }): void {
  const reason = demoSeedRefusal(env);
  if (reason !== null) throw new Error(`El seed de demo solo se ejecuta en local o dev: ${reason}.`);
}
