# Revisión de seguridad 2026-11

Revisión completa antes de hacer público el repositorio (#112), hecha el
2026-11-11 sobre `develop` en `4fb5621`, más el panel de administración y el
cobro de alquiler que llegaron a `develop` durante la revisión. Cubre secretos en todo el historial,
dependencias, aplicación, contenedores y despliegue, y lo que cambia al hacer
público el repo.

## Resumen

- No hay secretos reales en el repositorio ni en su historial. No hace falta
  rotar nada ni reescribir el historial.
- `npm audit`: ninguna vulnerabilidad alta ni crítica.
- La aplicación cumple el aislamiento por `owner_id` (AGENTS.md regla 7) en
  todas las queries y actions revisadas.
- Arreglado en esta revisión: nginx sin parches (SEG-03) y la imagen
  `app-tools` como root (SEG-04).
- Pendiente, con issue: CSP completa (#116), endurecer contenedores (#117) y
  el dominio interno de dev (#118).

## Hallazgos

Severidad: Alta, Media, Baja o Info.

| ID | Hallazgo | Severidad | Estado |
|---|---|---|---|
| SEG-01 | `gitleaks` marca `BETTER_AUTH_SECRET` en `.github/workflows/ci.yml:72` (commits `25339ad` y `7a57f2b`). Es el valor de prueba del job `e2e`, comentado como tal; no se usa fuera de CI | Info | Falso positivo |
| SEG-02 | `npm audit`: 4 moderadas en producción (`esbuild` vía `drizzle-kit`, solo afecta a su servidor de desarrollo, que no se arranca; `drizzle-kit` solo se usa en `npm run db:generate`) y 8 moderadas más en desarrollo (`minimatch` vía `eslint-config-next`). Sin altas ni críticas | Baja | Aceptado: se resuelven con Dependabot cuando haya versión sin cambio incompatible |
| SEG-03 | `gateway/Dockerfile` y `docker-compose.dev.yml` usaban `nginx:1.27-alpine`, una rama que ya no recibe parches | Media | Arreglado: `nginx:1.28-alpine` (rama estable) |
| SEG-04 | La imagen `app-tools` (migraciones) corría como root y con el código propiedad de root | Baja | Arreglado: `USER node` y `COPY --chown=node:node` en la etapa `tools` |
| SEG-05 | Gateway (`nginx`) y `backup` (`postgres`) corren como root; ningún servicio usa `read_only`, `cap_drop` ni `no-new-privileges` | Media | #117 |
| SEG-06 | `gateway/proxy-app.conf` reenvía el `X-Forwarded-Proto` del cliente sin comprobar que venga de un proxy de confianza | Baja | #117 |
| SEG-07 | El gateway publica `${APP_PORT}:8080` en todas las interfaces del host | Baja | #117 |
| SEG-08 | La CSP solo tiene `frame-ancestors 'none'`: no limita scripts, conexiones, `object-src`, `base-uri` ni `form-action` | Media | #116 |
| SEG-09 | El dominio interno de dev, `pisos.home.com`, cuelga de `home.com`, un dominio público de un tercero: fuera de la red local resuelve a servidores ajenos | Media | #118 |
| SEG-10 | La IP interna de NPM (`10.192.168.107`) aparece en `docs/arquitectura/infra.md`, `docs/flujo/despliegue-komodo.md`, `deploy/docker-compose.prod.yml` y las issues #11, #80 y #94 | Info | Aceptado: es una dirección privada (RFC 1918), no enrutable desde Internet, y sigue en el historial aunque se quite |
| SEG-11 | `/api/health` publica la versión desplegada | Info | Aceptado: los workflows de deploy la usan para verificar el despliegue |

## Lo que se revisó y está bien

### Secretos

- `.env*` está en `.gitignore` y `.dockerignore` (salvo `.env.example`), y
  `deploy/env/*.env` está ignorado. En el historial solo se ha añadido
  `.env.example`.
- Los secretos de despliegue llegan solo por variables de entorno
  (`deploy/docker-compose.prod.yml` con `${VAR:?}`) y por los secretos de
  GitHub (`KOMODO_WEBHOOK_*`). Las plantillas `deploy/env/*.env.example` los
  dejan vacíos.
- `src/server/email/index.ts` no escribe en el log el contenido de los emails,
  que lleva enlaces de un solo uso.

### Aplicación

- **Aislamiento (ADR-0002, regla 7).** Todas las queries de
  `src/features/*/queries.ts` y `src/features/summary/queries.ts` filtran por
  `actor.id`, que sale de la sesión. Todos los `update` y `delete` de las
  actions repiten el filtro `ownerId` en el `where`. Los `insert` fijan
  `ownerId: actor.id` y los esquemas Zod descartan cualquier `owner_id` del
  formulario. Las referencias cruzadas (inmueble, inquilino, categoría) se
  comprueban contra el mismo dueño antes de guardarse. Lo que llegó a
  `develop` durante la revisión también cumple: el cobro de alquiler
  (`src/features/rent-collections/`) comprueba inmueble, contrato y gastos de
  origen contra el dueño, y el panel `/admin` (`src/features/admin/`) exige
  `requireAdmin()` en todas sus queries y actions y solo muestra metadatos y
  recuentos, no el contenido de otros usuarios.
- **Políticas.** `src/server/auth/authorization.ts` y
  `src/domain/policies.ts` son el único punto que decide; el rol `admin` no
  da acceso al contenido de otros. El plugin `admin` de Better Auth solo
  concede `list`, `ban` y `delete` sobre usuarios y la gestión de sesiones,
  sin `impersonate` ni `set-role`. El rol se
  calcula desde `ADMIN_EMAILS`, nunca desde la petición.
- **Validación.** Todas las actions validan el formulario con Zod y los `id`
  con `z.uuid()` antes de consultar.
- **Cookies de sesión.** Better Auth 1.7.14 las crea con `HttpOnly`,
  `SameSite=Lax` y `Secure` (con prefijo `__Secure-`) cuando
  `BETTER_AUTH_URL` es `https://`, que es el caso de los dos stacks.
- **CSRF.** Better Auth rechaza las peticiones con cookies cuyo `Origin` no
  coincide con `BETTER_AUTH_URL`. Las Server Actions de Next.js 16 comparan
  `Origin` con `Host`.
- **Rate limit de `/api/auth`.** Doble: el gateway (30 peticiones por minuto y
  ráfaga de 10 por IP real) y el propio de Better Auth (`AUTH_RATE_LIMIT=on`
  por defecto). La IP real solo se toma de `X-Forwarded-For` si la conexión
  llega de un proxy de confianza.
- **Cabeceras.** HSTS, `X-Content-Type-Options`, `Referrer-Policy`,
  `X-Frame-Options: DENY` y `server_tokens off` en el gateway, y
  `poweredByHeader: false` en Next. La CSP queda pendiente (SEG-08).
- **Enlaces.** `deedUrl`, `receiptUrl`, `idDocumentUrl` y
  `signedContractUrl` solo aceptan `http:` y `https:`
  (`isValidDeedUrl` e `isValidReceiptUrl`). El único que se pinta como enlace
  usa `rel="noopener noreferrer"`.
- **Errores.** La validación de configuración solo nombra las variables, no
  sus valores. `/api/ready` devuelve `unavailable` sin detalles. En producción
  Next.js oculta el mensaje de los errores de servidor.
- **Endpoints públicos.** `/api/health` (estado y versión, sin base de datos)
  y `/api/ready` (estado). Ninguno devuelve datos de usuario. `/api/version`
  aún no existe.

### Contenedores y despliegue

- La imagen `app` corre con el usuario `app`; `app-tools`, con `node` desde
  esta revisión.
- Postgres no publica puertos; solo el gateway publica `APP_PORT`.
- Workflows: `permissions: contents: read` por defecto y permisos de escritura
  solo en el job que los necesita (`packages: write` en `build`,
  `contents: write` en `tag`, `{}` en `deploy`). Todas las acciones están
  fijadas por SHA. No se usa `pull_request_target`. El webhook a Komodo va
  firmado con HMAC SHA-256.

## Comandos y resultado

| Qué | Comando | Resultado |
|---|---|---|
| Secretos en todo el historial | `docker run --rm -v <checkout>:/repo:ro zricethezav/gitleaks:v8.21.2 detect --source=/repo --log-opts="--all" --redact` | 138 commits, 2 avisos, los dos SEG-01 |
| Ficheros sensibles alguna vez añadidos | `git log --all --diff-filter=A --name-only` filtrado por `.env`, `.pem`, `.key`, `id_rsa` y `credentials` | Solo `.env.example` |
| IPs, dominios y emails en el repo | `git grep` de rangos privados, `home.com` y emails | SEG-09 y SEG-10; los datos de Vesotel son públicos a propósito (aviso legal) |
| IPs y dominios en issues y comentarios | API de GitHub, 114 issues y PR y 88 comentarios | `10.192.168.107` en #11, #80 y #94; `pisos.home.com` en #94 y #106 |
| Dependencias de producción | `npm audit --omit=dev` | 4 moderadas, 0 altas, 0 críticas |
| Todas las dependencias | `npm audit` | 12 moderadas, 0 altas, 0 críticas |
| Imagen `app-tools` sin root | `docker run --rm <app-tools> id` y migración contra un Postgres 16 temporal | `uid=1000(node)`; 4 migraciones aplicadas |
| Gateway con nginx 1.28 | `nginx -v` y `nginx -t` en la imagen | `nginx/1.28.3`; configuración correcta |

Imágenes base: `node:22-alpine` (LTS hasta abril de 2027),
`nginx:1.28-alpine` (estable) y `postgres:16-alpine` (soporte hasta noviembre
de 2028).

## Pasos para hacer público el repositorio

Los hace el usuario, en este orden:

1. Hacer merge de #112 en `develop` y, si se quiere, en `main`.
2. Decidir #118 (dominio de dev). Si se cambia antes, las docs no publicarán
   un dominio ajeno.
3. Comprobar que `LICENSE` (todos los derechos reservados) y
   `"license": "UNLICENSED"` en `package.json` siguen siendo lo que se quiere
   publicar: sin licencia libre, el código es visible pero no reutilizable.
4. Revisar que no queden datos personales en issues, PR y comentarios. Esta
   revisión no encontró más que lo de SEG-10.
5. Hacer público el repo: Settings, General, Danger Zone, Change visibility.
6. En Settings, Code security, activar:
   - Secret scanning y Push protection.
   - Private vulnerability reporting (lo cita `SECURITY.md`).
   - Dependabot alerts y Dependabot security updates.
   - Dependabot version updates, con un `.github/dependabot.yml` para `npm`,
     `docker` y `github-actions` (issue aparte si se quiere).
7. Protección de ramas para `main` y `develop` (#31, descartada por ser
   privado): PR obligatorio, checks del CI en verde, sin force-push ni
   borrado.
8. En Settings, Actions, General: "Require approval for all external
   contributors" en los workflows de PR de forks.
9. Paquetes de GHCR (`app`, `app-tools`, `app-gateway` y `app-backup`):
   decidir la visibilidad. Si pasan a públicos, Komodo puede bajarlos sin
   token; si siguen privados, no cambia nada. Ninguna imagen contiene
   secretos (`.env*` está en `.dockerignore`).
10. Comprobar que los secretos de GitHub (`KOMODO_WEBHOOK_URL_*` y
    `KOMODO_WEBHOOK_SECRET`) siguen siendo secretos de repositorio y no
    variables.
