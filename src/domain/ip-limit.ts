const HOUR_MS = 60 * 60_000;

export type IpDecision = { allowed: boolean };

/**
 * R-USR-68: limite de peticiones por IP en una ventana de una hora.
 * El estado vive en memoria (una sola instancia de la app) y se reinicia con cada despliegue.
 * Un intento rechazado no cuenta.
 */
export function createIpLimiter({ max }: { max: number }) {
  const hits = new Map<string, number[]>();

  return {
    attempt(ip: string, now: number): IpDecision {
      // Limpia las IP sin actividad reciente para que el mapa no crezca sin limite.
      for (const [key, times] of hits) {
        if (times.every((at) => now - at >= HOUR_MS)) hits.delete(key);
      }
      const recent = (hits.get(ip) ?? []).filter((at) => now - at < HOUR_MS);
      if (recent.length >= max) {
        hits.set(ip, recent);
        return { allowed: false };
      }
      hits.set(ip, [...recent, now]);
      return { allowed: true };
    },
  };
}

/**
 * R-USR-68: IP del cliente a partir de `X-Forwarded-For`. El gateway la fija a la IP real ya
 * validada; con varias, manda la ultima (la anade el proxy mas cercano). Sin cabecera, null.
 */
export function clientIpFromForwardedFor(header: string | null): string | null {
  const last = header?.split(",").at(-1)?.trim();
  return last ? last : null;
}
