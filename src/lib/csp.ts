/** Content-Security-Policy con nonce por peticion (issue #116, hallazgo de #112). */

/** Nonce aleatorio de 128 bits en base64, nuevo en cada peticion. */
export function generateNonce(): string {
  return Buffer.from(crypto.randomUUID()).toString("base64");
}

/**
 * Construye la cabecera CSP. `'strict-dynamic'` deja cargar los chunks que
 * arranca un script con nonce. `'unsafe-eval'` solo en desarrollo (React lo usa
 * para reconstruir pilas de error). `style-src-attr` permite atributos `style`
 * en linea (barras de progreso); los bloques `<style>` siguen exigiendo nonce.
 */
export function buildCsp(nonce: string, isDev: boolean): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' 'nonce-${nonce}'`,
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}
