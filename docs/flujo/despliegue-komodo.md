# Despliegue en Komodo (stack dev)

Guía paso a paso para dar de alta `portal-pisos-dev`. Los pasos son manuales y
los haces tú: los valores secretos no pasan por ningún agente ni se versionan.
El porqué y la referencia están en
[../arquitectura/infra.md](../arquitectura/infra.md) y en ADR-0007 a ADR-0009.

Los nombres de menú de Komodo y NPM pueden variar según la versión. Si algo
no coincide, busca la opción equivalente.

Datos del stack de dev:

| Dato | Valor |
|---|---|
| Stack | `portal-pisos-dev` |
| Rama | `develop` |
| Compose | `deploy/docker-compose.prod.yml` |
| Variables | `deploy/env/dev.env.example` |
| Dominio | `pisos.home.com` (Nginx Proxy Manager, 10.192.168.107) |
| Imágenes | `ghcr.io/hugovelez16/portal-pisos/app`, `app-tools`, `app-gateway` y `app-backup`, tags `dev` (móvil) y `X.Y.Z-dev.N` |

## Antes de empezar

- El workflow `deploy-dev` ya publicó al menos una imagen. Mira el último
  tag en <https://github.com/hugovelez16/portal-pisos/pkgs/container/portal-pisos%2Fapp>
  o con `git tag --list 'v*-dev.*' --sort=-creatordate | head -1`. Debe existir
  también la etiqueta móvil `dev`, que `deploy-dev` actualiza en cada merge a
  `develop`. Para volver atrás, un tag fijo sin la `v` (por ejemplo
  `0.1.0-dev.12`) sirve como `APP_VERSION`.
- Los paquetes de GHCR son privados por defecto. Por eso hace falta el token
  del paso 1.

## 1. Token de GHCR en Komodo

1. En GitHub: Settings > Developer settings > Personal access tokens >
   Tokens (classic) > Generate new token.
2. Tiene que ser un token **classic** con `read:packages`: los tokens de
   grano fino no sirven para GHCR. Marca solo ese permiso. Pon una caducidad
   y anótala.
3. En Komodo: Settings > Providers > Docker Registry > Add account.
   Dominio `ghcr.io` (no `github.com`), usuario `hugovelez16` y el token.
4. Guarda. El token se escribe solo en Komodo.

## 2. Crear el stack

El compose no monta ningún fichero del repo: `gateway` y `backup` son
imágenes propias (`app-gateway` y `app-backup`), así que el stack no necesita
clonar el repo en el host ni montar `/etc/komodo` en Periphery. Hay dos formas
de darle el compose a Komodo.

Opción A, pegar el compose (Source: UI Defined). No hace falta repo ni Git
Account:

1. Komodo > Stacks > New Stack, nombre `portal-pisos-dev`, y el servidor del
   host.
2. En Config > Source elige UI Defined y pega el contenido de
   `deploy/docker-compose.prod.yml`.
3. En Config > Registry Account elige `ghcr.io` con la cuenta del paso 1.

Si el compose cambia en el repo, hay que volver a pegarlo.

Opción B, leerlo del repo:

1. Komodo > Stacks > New Stack, nombre `portal-pisos-dev`, y el servidor del
   host.
2. En Config > Source elige Git Repo: proveedor `github.com`, repo
   `hugovelez16/portal-pisos`, rama `develop`.
3. Run Directory: `.` (raíz del repo). File Paths: `deploy/docker-compose.prod.yml`.
4. En Config > Registry Account elige `ghcr.io` con la cuenta del paso 1.
5. Si el repo es privado, añade también la cuenta de GitHub en Providers para
   que Komodo pueda clonarlo.

## 3. Variables de entorno

En Config > Environment pega el contenido de `deploy/env/dev.env.example` y
rellena lo que falta. El fichero comenta cada variable.

Genera los dos secretos en tu máquina y pégalos en Komodo. No los pegues en
el chat ni los guardes en el repo:

```bash
openssl rand -base64 48   # BETTER_AUTH_SECRET
openssl rand -hex 24      # POSTGRES_PASSWORD
```

En el TOML del stack (Config, vista de texto), comprueba que
`registry_provider = "ghcr.io"` y que `registry_account` es la cuenta del
paso 1. Es la Registry Account con dominio `ghcr.io`. Estos campos no se
heredan del repo y la UI no siempre los muestra.

Pon también:

- `APP_VERSION=dev`: la etiqueta móvil, común a las cuatro
  imágenes. Para volver atrás, pon un tag fijo sin la `v` (ver "Antes de
  empezar").
- `BETTER_AUTH_URL=https://pisos.home.com`, sin barra final.
- `ADMIN_EMAILS`: tu email (R-USR-35). Sin él nadie es admin.
- `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET`: solo si activas Google. Las
  dos o ninguna.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` y `SMTP_FROM`: el SMTP
  que envía los correos de verificación y recuperación. Las cinco o ninguna;
  sin ellas nadie recibe esos correos.

`POSTGRES_PASSWORD` solo se aplica al crear el volumen. Si la cambias después,
Postgres sigue con la antigua.

## 4. Puerto del gateway

`APP_PORT` es el puerto del host donde publica el gateway, el único del
stack. En dev viene `3010`. Elige uno libre en el host
(`ss -ltn | grep :3010` no debe devolver nada) y distinto del de prod. Apunta
el valor: lo usas en el paso 7.

`GATEWAY_TRUSTED_PROXIES` ya trae NPM (`10.192.168.107/32`). Solo se toca si
el motor es podman (añade `10.89.0.0/16`) o NPM cambia de IP.

## 5. Webhook de Komodo y su secreto

1. En el stack, sección Webhooks, copia la URL del evento Deploy. Es la que
   usará `deploy-dev` (`KOMODO_WEBHOOK_URL_DEV`). Tiene que ser alcanzable
   desde internet, porque la llama GitHub Actions: si Komodo solo está en la
   red local, publica esa ruta (`/listener/...`) tras un proxy o usa un
   runner propio. Sin eso el despliegue automático no llega.
2. Define el secreto HMAC. En Komodo se configura en el Core
   (`KOMODO_WEBHOOK_SECRET`) o en el campo de secreto del propio webhook del
   stack. Genera uno con `openssl rand -hex 32`.
3. Komodo debe filtrar por la rama del stack (`develop`): el
   workflow envía `{"ref":"refs/heads/develop"}`. Con el compose pegado en la
   UI el webhook solo redespliega: tira de las imágenes nuevas.

## 6. Secretos de GitHub

Los workflows usan tres secretos del repositorio (infra.md, "Secretos del
repositorio"). `GITHUB_TOKEN` lo da Actions y no se da de alta.

| Secreto | Valor |
|---|---|
| `KOMODO_WEBHOOK_URL_DEV` | URL del webhook del paso 5 |
| `KOMODO_WEBHOOK_SECRET` | Secreto HMAC del paso 5 |
| `KOMODO_WEBHOOK_URL_PROD` | Solo para prod (ver "Diferencias para prod") |

Dalos de alta sin escribir el valor en la línea de comandos. `gh secret set`
pide el valor por la entrada estándar si no se pasa `--body`:

```bash
gh secret set KOMODO_WEBHOOK_URL_DEV --repo hugovelez16/portal-pisos
gh secret set KOMODO_WEBHOOK_SECRET --repo hugovelez16/portal-pisos
```

Pega el valor cuando lo pida y pulsa Enter y Ctrl-D. También sirve
`gh secret set <nombre> < fichero` con un fichero temporal fuera del repo que
borres después. Comprueba que existen, sin ver el valor:

```bash
gh secret list --repo hugovelez16/portal-pisos
```

Si faltan estos secretos, `deploy-dev` sigue publicando imágenes y solo omite
el webhook con un `[WARNING]`. `deploy-dev` solo comprueba que Komodo responde
al webhook sin error HTTP: no verifica la versión servida, porque
`pisos.home.com` es interno y GitHub Actions no llega.

Para prod hace falta además la variable del repositorio (no secreta)
`APP_URL_PROD`, con la URL pública de producción. `deploy-prod` la usa para
verificar `/api/health` y **falla con `[ERROR]` si no existe**:

```bash
gh variable set APP_URL_PROD --repo hugovelez16/portal-pisos --body "https://pisos.vesotel.com"
```

## 7. Host en Nginx Proxy Manager

1. NPM (puerto 81) > Hosts > Proxy Hosts > Add Proxy Host.
2. Domain Names: `pisos.home.com`.
3. Scheme `http`, Forward Hostname/IP la IP del host de Komodo y Forward Port
   el `APP_PORT` del paso 4.
4. Activa Websockets Support.
5. En SSL pide o asigna el certificado de `pisos.home.com` y activa Force SSL.
   `BETTER_AUTH_URL` es `https`: sin TLS el login falla.
6. El DNS local de `pisos.home.com` debe apuntar a NPM (10.192.168.107).

## 8. Primer despliegue y verificación

1. En Komodo, stack `portal-pisos-dev` > Deploy. Si falla el pull, revisa el
   token (paso 1) y que `APP_VERSION` existe en GHCR (ver "Problemas
   conocidos"). Los servicios `migrate` y
   `app` llevan `pull_policy: always`: cada despliegue descarga la imagen.
2. Mira los logs: `migrate` termina con éxito, y `app` y `gateway` quedan
   arriba. En dev no hay `backup`: pertenece al perfil `backup`, que dev no
   activa.
3. Comprueba los endpoints:

   ```bash
   curl -fsS https://pisos.home.com/api/health
   curl -fsS https://pisos.home.com/api/ready
   ```

   `/api/health` responde si la app vive. `/api/ready` responde si además
   llega a Postgres. Un 502 apunta a NPM o al puerto; un fallo de `ready`, a
   la base o a `POSTGRES_PASSWORD`.
4. En el navegador, abre `https://pisos.home.com`, regístrate con un email y
   entra (login). Si tu email está en `ADMIN_EMAILS`, tendrás rol admin.
5. Prueba el despliegue automático: un merge a `develop` dispara `deploy-dev`.
   Al terminar, Komodo redespliega solo. Con `APP_VERSION=dev` no hay que
   tocar nada: `deploy-dev` mueve la etiqueta `dev` a la imagen nueva y el
   despliegue la descarga. Si fijaste un tag para volver atrás, el stack
   no avanza hasta que vuelvas a poner `dev`.

## Problemas conocidos

Salieron al montar el stack de dev el 2026-11-11. Ninguno necesita pegar un
secreto en el chat ni en el repo.

### 1. `Failed to login to image registry ... Domain: 'github.com'`

- Causa: la cuenta de registro del stack tiene dominio `github.com`. Ese
  dominio es solo para la Git Account, que clona el repo. El registro de
  imágenes es `ghcr.io`.
- Solución: usa una cuenta con dominio `ghcr.io`. Los campos del stack son
  `registry_provider` y `registry_account`. No se heredan del repo y la UI no
  siempre los muestra: se ven y se editan en el TOML del stack. La cuenta se
  crea en Settings > Providers, o con `[[image_registry]]` en
  `core.config.toml` o en `periphery.config.toml`.

### 2. `unauthorized` al hacer pull de GHCR

- Causa: las imágenes son privadas y el token no vale. Los tokens de grano
  fino no sirven para GHCR.
- Solución: un token **classic** con `read:packages` (paso 1). Otra opción es
  hacer públicas las imágenes, pero no se puede deshacer y expone el build
  compilado y el esquema.

### 3. `'git' is not installed or available on $PATH` al refrescar el stack cache

- Causa: no falta git. `komodo-core` agotó su límite de PIDs (4596 hilos
  acumulados tras 7 semanas encendido) y la causa real aparece como
  `sh: Cannot fork`.
- Diagnóstico: `docker stats --no-stream komodo-core` y mira la columna PIDS.
- Solución: `docker restart komodo-core`. A largo plazo, actualiza Core.

### 4. El pull falla porque `APP_VERSION` no existe

- Causa: `APP_VERSION` conserva el valor de ejemplo y apunta a una versión
  que no está publicada.
- Solución: en dev, `APP_VERSION=dev` (#96). En prod, un `vX.Y.Z` publicado.

### 5. Backups en dev o NAS sin montar en prod

- Causa: `COMPOSE_PROFILES` y `BACKUP_*` solo se definen en prod.
- Solución: en dev no se definen. En prod, `COMPOSE_PROFILES=backup` y el
  NAS montado en `/mnt/nas_backups/portal_pisos` (ver "Backup en el NAS").

### 6. Gateway sin configuración y 502 en NPM (nota histórica)

Solo aplica si el compose vuelve a montar ficheros del repo (#100 los quitó).

- Síntoma: 502 en NPM. nginx arranca con su `default.conf` (puerto 80 en vez
  de 8080).
- Causa: Periphery corre en un contenedor sin `/etc/komodo` del host. Clona el
  repo dentro de su contenedor, el Docker del host resuelve los bind mounts
  (`../gateway/*`) en el disco del host y crea directorios vacíos.
- Diagnóstico: `docker inspect <gateway> --format '{{range .Mounts}}{{.Source}}{{println}}{{end}}'`
  y `ls -la` de esas rutas en el host. Si son carpetas, es esto.
- Solución: monta `/etc/komodo:/etc/komodo` (misma ruta a los dos lados) en el
  compose de Periphery, borra `/etc/komodo/repos/<stack>` en el host y vuelve
  a desplegar.

## Diferencias para prod

Mismo compose y mismos pasos, con estos cambios (`deploy/env/prod.env.example`):

| Qué | Dev | Prod |
|---|---|---|
| Stack | `portal-pisos-dev` | `portal-pisos-prod` |
| Rama | `develop` | `main` |
| `COMPOSE_PROJECT_NAME` | `portal-pisos-dev` | `portal-pisos-prod` |
| `APP_VERSION` | `dev` (móvil; o `X.Y.Z-dev.N` para volver atrás) | `vX.Y.Z` (con la `v`, fija) |
| `BETTER_AUTH_URL` | `https://pisos.home.com` | `https://pisos.vesotel.com` |
| `APP_PORT` | `3010` | otro puerto libre, por ejemplo `3000` |
| Secreto de GitHub de la URL | `KOMODO_WEBHOOK_URL_DEV` | `KOMODO_WEBHOOK_URL_PROD` |
| Verificación del deploy | solo el webhook (sin `APP_URL`) | `/api/health` en `APP_URL_PROD` (obligatoria) |
| Workflow | `deploy-dev` | `deploy-prod` |
| `COMPOSE_PROFILES` | sin definir (sin backups) | `backup` |
| Host de NPM | `pisos.home.com` | `pisos.vesotel.com`, también en el Nginx del VPS (infra.md, "Cadena de red") |
| Redirección de Google OAuth | `https://pisos.home.com/api/auth/callback/google` | `https://pisos.vesotel.com/api/auth/callback/google` |

## Backup en el NAS (solo prod)

Dev no hace backups ni monta el NAS. En prod, `COMPOSE_PROFILES=backup`
activa el servicio `backup`. Tras el primer despliegue de prod:

1. En el host, comprueba que el NAS está montado:

   ```bash
   findmnt /mnt/nas_backups/portal_pisos
   ```

   Debe mostrar un montaje `nfs`, `nfs4`, `cifs` o `smb3`. Con
   `create_host_path: false`, si falta, el servicio `backup` no arranca.
2. Lanza un backup manual desde el stack (o en el host, con el compose del
   repo y las mismas variables):

   ```bash
   docker compose -f deploy/docker-compose.prod.yml --profile backup run --rm backup once
   ```

3. Comprueba que hay un fichero:

   ```bash
   ls -l /mnt/nas_backups/portal_pisos/daily/
   ```

   Nombre esperado: `portal_pisos-AAAAMMDD-HHMMSS.dump`.
4. Si el log dice `[ERROR] ... no es un punto de montaje`, el NAS no está
   montado en el host. Móntalo y reinicia el servicio `backup`.

Además:

- Usa un `BETTER_AUTH_SECRET` y un `POSTGRES_PASSWORD` distintos de los de dev.
- `KOMODO_WEBHOOK_SECRET` puede ser el mismo en los dos webhooks.
- El dominio de prod de v1 es `pisos.vesotel.com`. El DNS, el Nginx del VPS,
  NPM y Google Cloud los configura el usuario antes del primer despliegue.
