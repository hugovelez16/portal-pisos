import { PostHog } from "posthog-node";
import { POSTHOG_APP, POSTHOG_HOST, getPosthogKey } from "@/lib/posthog";

/** Reporte de errores del servidor a PostHog Error Tracking (issue #211). */

export type RequestErrorInfo = { path: string; method: string; headers?: unknown };
export type RequestErrorContext = { routerKind?: string; routePath?: string; routeType?: string; renderSource?: string };

/** Lo minimo que se usa de posthog-node, para poder probarlo sin red. */
export type ErrorSink = {
  captureException: (error: unknown, distinctId?: string, props?: Record<string, unknown>) => Promise<void> | void;
};

type Deps = { key?: string; sink?: ErrorSink };

let client: PostHog | undefined;

function defaultSink(key: string): ErrorSink {
  client ??= new PostHog(key, { host: POSTHOG_HOST, flushAt: 1, flushInterval: 0 });
  return client as unknown as ErrorSink;
}

/** Quita query y hash: pueden llevar tokens (recuperacion, verificacion). */
function pathOnly(path: string): string {
  return path.split(/[?#]/)[0] || "/";
}

function isAdminPath(path: string): boolean {
  return path === "/admin" || path.startsWith("/admin/");
}

/**
 * Registra `[ERROR]` en el log y, si hay clave, envia la excepcion a PostHog con ruta, metodo y
 * digest. Nunca envia cuerpo ni cabeceras de la peticion ni la query. Sin clave no envia nada;
 * un fallo del envio no se propaga.
 */
export async function reportRequestError(
  error: unknown,
  request: RequestErrorInfo,
  context: RequestErrorContext,
  deps: Deps = {},
): Promise<void> {
  const path = pathOnly(request.path);
  const digest = (error as { digest?: unknown } | null)?.digest;
  const message = error instanceof Error ? error.message : String(error);
  console.error(`[ERROR] ${request.method} ${path}${typeof digest === "string" ? ` digest=${digest}` : ""}: ${message}`);

  const key = "key" in deps ? deps.key : getPosthogKey();
  if (!key || isAdminPath(path)) return;
  try {
    const sink = deps.sink ?? defaultSink(key);
    await sink.captureException(error, "server", {
      $process_person_profile: false,
      app: POSTHOG_APP,
      path,
      route_path: context.routePath,
      route_type: context.routeType,
      method: request.method,
      digest: typeof digest === "string" ? digest : undefined,
    });
  } catch {
    console.error("[ERROR] No se pudo enviar el error a PostHog");
  }
}
