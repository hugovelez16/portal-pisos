import { POSTHOG_ASSETS_HOST, POSTHOG_HOST } from "@/lib/posthog";

/** Content-Security-Policy con nonce por peticion (issue #116, hallazgo de #112). */

/** Nonce aleatorio de 128 bits en base64, nuevo en cada peticion. */
export function generateNonce(): string {
  return Buffer.from(crypto.randomUUID()).toString("base64");
}

/**
 * Construye la cabecera CSP. `'strict-dynamic'` deja cargar los chunks que
 * arranca un script con nonce. `'unsafe-eval'` solo en desarrollo (React lo usa
 * para reconstruir pilas de error). PostHog (UE, issue #148): `connect-src` a su
 * host de eventos y de assets; el host de assets en `script-src` solo lo usan los
 * navegadores sin `'strict-dynamic'` (con el, el grabador lo carga un script con nonce).
 * `style-src-attr` permite atributos `style` en linea (barras de progreso); los bloques `<style>` siguen exigiendo nonce.
 */
export function buildCsp(nonce: string, isDev: boolean): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' ${POSTHOG_ASSETS_HOST}${isDev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' 'nonce-${nonce}'`,
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    `connect-src 'self' ${POSTHOG_HOST} ${POSTHOG_ASSETS_HOST}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}
