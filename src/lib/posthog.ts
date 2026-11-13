/** Configuracion de PostHog (issue #148). Logica pura: sin imports de posthog-js para poder probarla en node. */

export const POSTHOG_HOST = "https://eu.i.posthog.com";
export const POSTHOG_ASSETS_HOST = "https://eu-assets.i.posthog.com";

/** Atributo que marca los datos de usuario que vienen de la base de datos; las grabaciones enmascaran su texto. */
export const SENSITIVE_ATTR = "data-sensitive";

/** Rutas sin grabacion: panel de administracion, recuperacion de contrasena y verificacion de email. */
const RECORDING_EXCLUDED = ["/admin", "/recuperar", "/verificar"];

export function isRecordingExcluded(pathname: string): boolean {
  return RECORDING_EXCLUDED.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/**
 * Clave publica del proyecto. Se lee por nombre dinamico para que Next no la
 * sustituya en el build: la imagen es la misma en dev y prod y la clave llega
 * en runtime desde el entorno del stack. Sin clave, PostHog no se carga.
 */
export function getPosthogKey(env: Record<string, string | undefined> = process.env): string | undefined {
  const name = "NEXT_PUBLIC_POSTHOG_KEY";
  const key = env[name]?.trim();
  return key ? key : undefined;
}

/** Quita query y hash: los enlaces de recuperacion y verificacion llevan tokens. */
export function stripUrl(value: unknown): unknown {
  if (typeof value !== "string") return value;
  try {
    const url = new URL(value);
    return url.origin + url.pathname;
  } catch {
    return value;
  }
}

export type CaptureResult = { uuid: string; event: string; properties: Record<string, unknown> };

const URL_FIELDS = ["$current_url", "$referrer", "$initial_current_url", "$initial_referrer"];

export function sanitizeEvent(event: CaptureResult | null): CaptureResult | null {
  if (!event?.properties) return event;
  const properties = { ...event.properties };
  for (const field of URL_FIELDS) {
    if (field in properties) properties[field] = stripUrl(properties[field]);
  }
  return { ...event, properties };
}

/** Opciones de `posthog.init`. Las paginas vistas se mandan a mano (ver PostHogProvider). */
export function buildPosthogConfig(pathname: string) {
  return {
    api_host: POSTHOG_HOST,
    person_profiles: "identified_only" as const,
    persistence: "memory" as const,
    capture_pageview: false as const,
    autocapture: false,
    disable_session_recording: isRecordingExcluded(pathname),
    session_recording: {
      maskAllInputs: true,
      maskTextSelector: `[${SENSITIVE_ATTR}]`,
    },
    before_send: sanitizeEvent,
  };
}
