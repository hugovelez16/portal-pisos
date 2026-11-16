# Infraestructura

Las decisiones están en ADR-0007, ADR-0008 y ADR-0009. Esto se monta en F3
(stacks y workflows) y en F5 (backups).

## Cadena de red

```text
Internet
  |  pisos.vesotel.com (prod) -> IP pública del VPS
  v
VPS (Nginx, pasarela hacia la red local)
  |  X-Real-IP, X-Forwarded-For, X-Forwarded-Proto https
  |  proxy_pass http://127.0.0.1:9010
  v
túnel SSH inverso (el puerto 9010 del VPS llega a la red local)
  v
Nginx Proxy Manager (red local, 10.192.168.107; el puerto 81 es su panel)
  v
gateway (nginx del compose, único puerto expuesto del stack)
  |  cabeceras de seguridad, rate limit en /api/auth, X-Forwarded-For
  v
app (Next.js standalone) ---> postgres (red interna del compose)
```

## Gateway y proxies de confianza

El `gateway` publica en el host solo `APP_PORT` (3000 por defecto), en la IP
`APP_BIND` (todas las interfaces por defecto). Fija `APP_BIND` a la IP por la que
llega NPM, o a `127.0.0.1` si NPM va en el mismo host; si no, limita con el
cortafuegos del host el acceso a `APP_PORT` a NPM. La app y Postgres no publican
puertos: el resto del stack es accesible únicamente por la red interna del compose.

La IP real del cliente la pone el Nginx del VPS (`$remote_addr`) y la añade a
`X-Forwarded-For` con `$proxy_add_x_forwarded_for`. El gateway usa
`real_ip_header X-Forwarded-For` y `real_ip_recursive on`: recorre la cadena de
derecha a izquierda, salta los proxies de confianza y se queda con la primera
IP que no lo es. Sin esa confianza, el rate limit contaría la IP de NPM.

Proxies de confianza (`set_real_ip_from`):

| Proxy | Valor |
|---|---|
| NPM | `10.192.168.107/32` |
| Extremo del túnel SSH | `127.0.0.0/8` |
| Red Docker del compose | `172.16.0.0/12` |

La lista se ajusta con `GATEWAY_TRUSTED_PROXIES` (IPs o CIDR separados por
espacios o comas). Si se define, sustituye a la lista por defecto entera. Con
podman la red del compose suele ser `10.89.0.0/16`: añádela.

Otras reglas del gateway:

- Hacia la app envía `X-Forwarded-For` con la IP real ya validada, no con lo que
  trajera el cliente.
- `X-Forwarded-Proto` solo se respeta si la conexión directa viene de un proxy de
  confianza (`geo` sobre `$realip_remote_addr`, con la misma lista). Un cliente
  que llegue directo no lo fija: la app recibe el esquema de la conexión.
- Corre sin root (`nginxinc/nginx-unprivileged`, uid 101, escucha en 8080).
  `30-trusted-proxies.sh` escribe las listas en `/tmp`.
- Rate limit en `/api/auth`: 30 peticiones por minuto y IP, con ráfaga de 10;
  responde 429 al superarlo.
- Límite por IP de las acciones públicas que envían correo (reenvío de
  verificación, recuperación) o usan un token (`resetPasswordAction`): lo aplica
  la app (R-USR-68), no el gateway, con la IP de `X-Forwarded-For` que el gateway
  fija a la IP real validada. Los contadores viven en memoria y se reinician con
  cada despliegue.
- Cabeceras: HSTS, `X-Content-Type-Options`, `Referrer-Policy` y
  `X-Frame-Options: DENY`. La CSP no la pone el gateway: la envía la app con un
  nonce por petición (`src/proxy.ts`, `src/lib/csp.ts`), incluido
  `frame-ancestors 'none'`.
- Respeta `Upgrade` y `Connection` (WebSockets) y admite cuerpos de hasta 10 MB.
- En local no se publica Postgres: para consultarlo usa
  `docker compose -f docker-compose.dev.yml exec postgres psql`. Para el e2e
  desde el host, publica el puerto con un fichero de override de compose que
  no se versiona.

## Stacks de Komodo (mismo host)

| Stack | Rama | Imagen | Despliegue |
|---|---|---|---|
| `portal-pisos-dev` | `develop` | `ghcr.io/hugovelez16/portal-pisos/app:dev` (móvil) o `app:X.Y.Z-dev.N` (fija) | Webhook HMAC desde `deploy-dev` |
| `portal-pisos-prod` | `main` | `ghcr.io/hugovelez16/portal-pisos/app:vX.Y.Z` y `latest` | Webhook HMAC desde `deploy-prod` |

Guía paso a paso para dar de alta el stack de dev (y diferencias para prod):
[../flujo/despliegue-komodo.md](../flujo/despliegue-komodo.md). Las variables de
cada stack están en `deploy/env/dev.env.example` y `deploy/env/prod.env.example`.

Cada stack lleva su propio Postgres, un servicio `migrate` de un solo uso (la
imagen tools) y `gateway`. El gateway y el backup son imágenes propias
(`app-gateway` y `app-backup`, versionadas igual que `app`): el compose no monta
ficheros del repo. Komodo hace pull de GHCR con un token que tiene el
permiso `read:packages`.

## Runner autoalojado de GitHub Actions

Los tres workflows (`ci`, `deploy-dev` y `deploy-prod`) corren en un runner
autoalojado para no gastar los 2.000 minutos mensuales de Actions.

| Dato | Valor |
|---|---|
| Máquina | VM `gh-runner-01` en Proxmox |
| Instancias | 2 del runner en la misma VM, así que hay dos jobs a la vez como máximo |
| Etiquetas | `self-hosted`, `linux`, `x64`, `portal-pisos` |
| `runs-on` | `[self-hosted, portal-pisos]` en todos los jobs |

El runner tiene Docker y las dependencias del sistema de Chromium; Node 22 lo
instala `actions/setup-node`. Los workflows no usan `sudo`: Playwright solo descarga el navegador
(`npx playwright install chromium`, sin `--with-deps`).

Como dos E2E pueden coincidir en la VM, el Postgres del servicio se publica en
un puerto aleatorio del host (`job.services.postgres.ports['5432']`) y la app
de prueba usa otro puerto libre. El runner es persistente: los jobs que hacen
`docker login` cierran sesión al terminar (`docker logout ghcr.io`) y no dejan
secretos fuera del workspace.

Para ahorrar trabajo:

- `calidad` junta los tests de hooks, markdownlint, enlaces, lint, typecheck y
  tests unitarios en un solo job.
- El job `docker` del CI solo corre si el PR cambia `Dockerfile*`, `gateway/**`,
  `deploy/**`, `package.json` o `package-lock.json` (lo decide el job
  `cambios`). Un job omitido cuenta como superado.
- `deploy-dev` no se ejecuta si la fusión solo cambia `docs/**`, `**/*.md` o
  `.github/ISSUE_TEMPLATE/**`.

El repositorio debe seguir siendo **privado** mientras use un runner
autoalojado: en un repo público, el código de un PR externo correría en la VM.
Mientras sea privado, solo quien tiene acceso al repo lanza código en ella.

## Workflows de deploy

| Workflow | Disparo | Versión | Imágenes | Tag git |
|---|---|---|---|---|
| `deploy-dev` | push a `develop` | `X.Y.Z-dev.<run_number>` | `app`, `app-tools`, `app-gateway` y `app-backup` con `X.Y.Z-dev.N` y `dev` | `vX.Y.Z-dev.N` |
| `deploy-prod` | push a `main` | `X.Y.Z` | `app`, `app-tools`, `app-gateway` y `app-backup` con `vX.Y.Z` y `latest` | `vX.Y.Z` |

`dev` es una etiqueta móvil: `deploy-dev` la mueve a la imagen de cada merge y
el stack de dev (`APP_VERSION=dev`, `pull_policy: always`) la descarga al
desplegar. Prod no la usa: versión fija `vX.Y.Z`, para poder volver atrás.

`X.Y.Z` sale de `package.json` (ADR-0007) y los workflows no lo modifican. Las
imágenes viven bajo `ghcr.io/hugovelez16/portal-pisos/`.

### Jobs de los workflows de deploy

`deploy-dev` y `deploy-prod` tienen la misma estructura:

| Job | Qué hace | Depende de |
|---|---|---|
| `version` | Calcula la versión una vez y la publica como salida | |
| `build` | Matriz con `app`, `app-tools`, `app-gateway` y `app-backup`: construye y publica cada imagen en paralelo, con caché de buildx `type=gha` y `scope` por imagen | `version` |
| `tag` | Crea el tag git `vX.Y.Z` (si ya existe, no hace nada) | `version`, `build` |
| `deploy` | Llama al webhook de Komodo (firmado con HMAC SHA-256 en `X-Hub-Signature-256`, cuerpo `{"ref":"refs/heads/<rama>"}`). En prod, además, verifica el resultado | `version`, `build`, `tag` |

En dev, `deploy` solo comprueba que Komodo responde al webhook sin error HTTP:
`pisos.home.com` es un dominio interno al que no llega GitHub Actions, así que
no se verifica la versión servida.

En prod, Komodo responde 200 aunque rechace la firma (`Signature does not
equal expected`, #108). Por eso `deploy-prod` consulta `<APP_URL_PROD>/api/health`
cada 15 s, hasta 10 minutos, y falla con `[ERROR]` si `version` no es la recién
publicada. `APP_URL_PROD` es obligatoria: si falta, el job falla con `[ERROR]`
en vez de saltarse la verificación.

Para repetir solo el despliegue (por ejemplo, tras corregir el webhook en
Komodo), abre el run en Actions y pulsa "Re-run failed jobs": `version`,
`build` y `tag` ya están en verde y no se vuelven a ejecutar.

El job `docker` del CI usa los mismos `scope` de caché que `build` y solo la
lee, así que no reconstruye las capas que no han cambiado.

### Secretos del repositorio

Se dan de alta en Settings > Secrets and variables > Actions. Los valores no se
versionan.

| Secreto | Uso |
|---|---|
| `KOMODO_WEBHOOK_URL_DEV` | URL del webhook de despliegue del stack `portal-pisos-dev` |
| `KOMODO_WEBHOOK_URL_PROD` | URL del webhook de despliegue del stack `portal-pisos-prod` |
| `KOMODO_WEBHOOK_SECRET` | Secreto HMAC configurado en Komodo para validar el webhook |

Variable de Actions (no secreta), obligatoria para prod: `APP_URL_PROD`, URL
pública de producción (por ejemplo `https://pisos.ejemplo.es`), para que
`deploy-prod` verifique la versión servida. No existe `APP_URL_DEV`.

`GITHUB_TOKEN` lo da Actions y publica en GHCR y crea el tag. Si faltan la URL
o el secreto de Komodo, el paso del webhook se omite con un aviso `[WARNING]` y
el workflow no falla: el alta de los stacks en Komodo es del usuario. La
excepción es `APP_URL_PROD`, cuya ausencia hace fallar `deploy-prod`.

## Backups (solo prod)

El compose de prod vive en `deploy/docker-compose.prod.yml` (gateway, app,
postgres, migrate y backup). No tiene rutas relativas al repo, así que Komodo lo
lee del repo o se pega en la UI sin más (sin repo ni Git Account, y sin montar
`/etc/komodo` en Periphery). Dar de alta el stack es del usuario.

El servicio `backup` (imagen `app-backup`, de `deploy/backup/Dockerfile`: `backup.sh`
sobre `postgres:16-alpine`)
pertenece al perfil de compose `backup`. Prod lo activa con
`COMPOSE_PROFILES=backup` (`deploy/env/prod.env.example`); dev no lo activa, así
que no hay copias de preproducción ni se monta el NAS. Sin el perfil, el
comando manual lleva `--profile backup`.

- Hace `pg_dump` en formato custom cada día a `BACKUP_TIME` y comprueba el dump
  con `pg_restore --list`.
- Guarda en `daily/` y, los domingos, copia a `weekly/`. Nombre:
  `portal_pisos-AAAAMMDD-HHMMSS.dump`.
- Retención: 7 diarias y 4 semanales.
- Destino: `/mnt/nas_backups/portal_pisos` en el host (NAS por NFS), como bind
  mount en `/backups`. Con `create_host_path: false` el motor no crea la carpeta
  si falta.
- Si el destino no es un montaje de red (`nfs`, `nfs4`, `cifs` o `smb3` en
  `/proc/self/mountinfo`) o no se puede escribir, sale con `[ERROR]` y no
  escribe: un directorio del disco del host no pasa la comprobación. En el
  bucle diario, un fallo registra `[WARNING]` y reintenta al día siguiente;
  revisa los logs del contenedor.
- Backup manual: `docker compose -f deploy/docker-compose.prod.yml --profile backup run --rm backup once`.

### Endurecimiento de los contenedores (prod)

- `app`, `gateway` y `backup` llevan `read_only: true`, `cap_drop: [ALL]` y
  `security_opt: [no-new-privileges:true]`; `migrate` lleva las dos últimas.
  Postgres no: su entrypoint necesita cambiar de usuario.
- Los `tmpfs` cubren lo que escriben: `/tmp` en los tres, `/app/.next/cache` en la
  app y `/etc/nginx/conf.d` en el gateway (nginx genera ahí `default.conf`).
- El backup corre como `BACKUP_USER` (por defecto `70:70`, el usuario `postgres` de la
  imagen). La carpeta del NAS debe ser escribible por ese uid. Con NFS y `root_squash`
  (lo habitual) root ya no escribiría como root, así que da la carpeta a ese uid en
  el NAS o ajusta `BACKUP_USER` al uid propietario. Comprueba permisos y
  `root_squash` con `docker compose ... run --rm backup once`.

### Variables de los stacks

Valen para dev y prod (plantillas en `deploy/env/*.env.example`, sin secretos).
`COMPOSE_PROJECT_NAME` (por defecto `portal-pisos-prod`) separa los recursos de
cada stack. Los valores no se versionan.

| Variable | Uso |
|---|---|
| `COMPOSE_PROJECT_NAME` | Nombre del proyecto compose (`portal-pisos-dev` o `portal-pisos-prod`) |
| `APP_VERSION` | Versión de las imágenes `app` y `app-tools` (obligatoria) |
| `POSTGRES_PASSWORD` | Contraseña de Postgres (obligatoria) |
| `POSTGRES_USER`, `POSTGRES_DB` | Usuario y base (por defecto `app`) |
| `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` | Autenticación (obligatorias) |
| `ADMIN_EMAILS`, `AUTH_RATE_LIMIT`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Como en `.env.example` |
| `NEXT_PUBLIC_POSTHOG_KEY` | Clave pública de PostHog (UE), opcional; se lee en runtime. Sin ella no se carga |
| `APP_PORT`, `APP_BIND`, `GATEWAY_TRUSTED_PROXIES` | Puerto, IP de publicación (por defecto `0.0.0.0`) y proxies del gateway |
| `BACKUP_USER` | Solo prod. uid:gid del backup (por defecto `70:70`) |
| `COMPOSE_PROFILES` | `backup` en prod para activar el servicio `backup`; sin definir en dev |
| `BACKUP_HOST_DIR` | Solo prod. Carpeta del NAS en el host (por defecto `/mnt/nas_backups/portal_pisos`) |
| `BACKUP_TIME` | Hora del backup diario, `HH:MM` (por defecto `03:00`) |
| `BACKUP_KEEP_DAILY`, `BACKUP_KEEP_WEEKLY` | Copias a conservar (7 y 4) |
| `BACKUP_MOUNT_FSTYPES` | Tipos de montaje aceptados (por defecto `nfs nfs4 cifs smb3`) |

### Restauración

1. Elige el dump en `/mnt/nas_backups/portal_pisos/daily` o `weekly`.
2. Para la app: `docker compose -f deploy/docker-compose.prod.yml stop app gateway`.
3. Restaura sobre una base vacía (créala de nuevo si hace falta):

   ```bash
   docker compose -f deploy/docker-compose.prod.yml exec -T postgres \
     pg_restore -U app -d app --no-owner --clean --if-exists \
     < /mnt/nas_backups/portal_pisos/daily/<fichero>.dump
   ```

4. Comprueba los datos (por ejemplo, `select count(*)` de una tabla) y arranca:
   `docker compose -f deploy/docker-compose.prod.yml up -d`.

Probado en local (2026-11-11) con Postgres 16: dump con `backup.sh once` de una
tabla de 250 filas, `pg_restore` en un Postgres limpio y recuento de 250 filas
en ambos. Con un destino que no es montaje de red el script sale con `[ERROR]`
y no escribe.
