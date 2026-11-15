/** Configuracion de PostHog (issue #148). Logica pura: sin imports de posthog-js para poder probarla en node. */

export const POSTHOG_HOST = "https://eu.i.posthog.com";
/** El proyecto de PostHog es compartido con otras apps; la alerta de Error Tracking filtra por esta propiedad (#218). */
export const POSTHOG_APP = "portal-pisos";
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

function isAdminUrl(value: unknown): boolean {
  if (typeof value !== "string") return false;
  try {
    const { pathname } = new URL(value);
    return pathname === "/admin" || pathname.startsWith("/admin/");
  } catch {
    return false;
  }
}

export function sanitizeEvent(event: CaptureResult | null): CaptureResult | null {
  if (!event?.properties) return event;
  // #211: los errores del panel de admin no se envian, igual que sus grabaciones.
  if (event.event === "$exception" && isAdminUrl(event.properties.$current_url)) return null;
  const properties: Record<string, unknown> = { ...event.properties, app: POSTHOG_APP };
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
    capture_exceptions: true,
    disable_session_recording: isRecordingExcluded(pathname),
    session_recording: {
      maskAllInputs: true,
      maskTextSelector: `[${SENSITIVE_ATTR}]`,
    },
    before_send: sanitizeEvent,
  };
}

/**
 * Eventos de negocio (issue #176). Unica fuente: el nombre del evento y las propiedades permitidas
 * con sus valores. Nunca importes, nombres, direcciones, documentos, emails, notas ni ids de registros.
 */
export const EVENT_SPEC = {
  account_created: { method: ["email", "google"] },
  property_created: {},
  transaction_created: { kind: ["income", "expense"], source: ["manual", "duplicate", "recurring"] },
  rent_collection_created: {},
  recurring_template_created: { origin: ["own", "service_contract", "lease"] },
  lease_created: {},
  account_export_downloaded: {},
} as const satisfies Record<string, Record<string, readonly string[]>>;

type Spec = typeof EVENT_SPEC;
export type EventName = keyof Spec;
export type EventProps<E extends EventName> = { [K in keyof Spec[E]]: Spec[E][K] extends readonly (infer V)[] ? V : never };
/** Sin propiedades en la tabla, el helper no admite argumento. */
export type EventArgs<E extends EventName> = keyof Spec[E] extends never ? [] : [props: EventProps<E>];

type TrackDeps = {
  isLoaded: () => boolean;
  capture: (event: string, props?: Record<string, string>) => void;
  pathname?: () => string;
};

/** Envia el evento solo si PostHog esta cargado (hay clave) y no se esta en /admin. */
export function trackWith<E extends EventName>(deps: TrackDeps, event: E, ...args: EventArgs<E>): void {
  if (!deps.isLoaded()) return;
  const path = deps.pathname?.();
  if (path !== undefined && (path === "/admin" || path.startsWith("/admin/"))) return;
  deps.capture(event, args[0] as Record<string, string> | undefined);
}

/** Parametro de la URL de destino con el evento que acaba de ocurrir (lo lee PostHogEvents y lo quita). */
export const EVENT_PARAM = "ev";

/** Anade el evento a la ruta de destino de un redirect tras guardar con exito. */
export function withEvent<E extends EventName>(path: string, event: E, ...args: EventArgs<E>): string {
  const value = JSON.stringify({ event, props: args[0] });
  return `${path}${path.includes("?") ? "&" : "?"}${EVENT_PARAM}=${encodeURIComponent(value)}`;
}

/** Valida el valor de la URL contra la tabla; cualquier cosa distinta se descarta. */
export function decodeEvent(raw: string | null): { event: EventName; props: Record<string, string> | undefined } | null {
  if (!raw) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof data !== "object" || data === null) return null;
  const { event, props } = data as { event?: unknown; props?: unknown };
  if (typeof event !== "string" || !Object.hasOwn(EVENT_SPEC, event)) return null;
  const allowed: Record<string, readonly string[]> = EVENT_SPEC[event as EventName];
  const keys = Object.keys(allowed);
  if (keys.length === 0) return props === undefined || props === null ? { event: event as EventName, props: undefined } : null;
  if (typeof props !== "object" || props === null) return null;
  const given = props as Record<string, unknown>;
  if (Object.keys(given).length !== keys.length) return null;
  for (const key of keys) {
    const value = given[key];
    if (typeof value !== "string" || !allowed[key]!.includes(value)) return null;
  }
  return { event: event as EventName, props: given as Record<string, string> };
}
