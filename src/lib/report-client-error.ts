import posthog from "posthog-js";

/**
 * #211: envia a PostHog la excepcion de una pantalla de error. Solo si PostHog esta cargado (hay
 * clave) y la pantalla no es del panel de admin; `before_send` ya quita query y hash de la URL.
 */
export function reportClientError(error: Error & { digest?: string }): void {
  if (!posthog.__loaded) return;
  if (window.location.pathname === "/admin" || window.location.pathname.startsWith("/admin/")) return;
  posthog.captureException(error, error.digest ? { digest: error.digest } : undefined);
}
