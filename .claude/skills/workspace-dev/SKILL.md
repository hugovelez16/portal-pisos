---
name: workspace-dev
description: Prepara y levanta el entorno de desarrollo de un worktree aislado (Docker Compose con puerto y .env propios, migraciones y comprobaciones), tanto si lo creó Orca como si se creó a mano. Usar cuando el usuario pida levantar el entorno dev, iniciar un workspace o preparar un worktree para ejecutar la app y los tests.
disable-model-invocation: true
---

# workspace-dev

Cada worktree tiene su propio entorno y no pisa a los demás. Contexto en
`docs/flujo/orca.md`.

## Qué deja listo

`.env` propio (lo genera `./bin/orca-setup`, sin leerlo ni mostrarlo) con
`COMPOSE_PROJECT_NAME`, `APP_PORT` y `BETTER_AUTH_URL` propios (puerto 3001 a
3499 según la ruta). Contenedores, red, volúmenes y `postgres` con nombre
propio. Vale igual si el worktree lo creó Orca o se creó a mano.

## Reglas

- No imprimas ni copies `.env` ni tokens (AGENTS.md regla 8). Para comprobar
  una variable usa `grep -c '^CLAVE=' .env` (solo cuenta) o lee solo
  `APP_PORT` con `grep -m1 '^APP_PORT=' .env`. El hook bloquea leer `.env*`.
- Docker siempre con `docker compose -f docker-compose.dev.yml ...`. Los
  montajes llevan sufijo `:z` (SELinux, Podman). `docker` puede ser un enlace
  a `podman`.
- Arranca el entorno solo si el usuario lo pidió. No reinicies ni reconstruyas
  por cambios de código: `app` recarga en caliente. Reconstruye solo si cambia
  `package.json` o el `Dockerfile` y el usuario lo ordena.
- Sin commit, push ni PR por iniciativa propia. Sin emojis.

## Fase 1: identificar el worktree

```bash
git branch --show-current
MAIN_REPO_ROOT=$(git worktree list --porcelain | sed -n '1s/^worktree //p')
```

Los `./bin/*` actúan siempre sobre el worktree desde el que se invocan.

## Fase 2: `.env` del worktree

```bash
test -f .env && echo "existe" || echo "no existe"
grep -c '^COMPOSE_PROJECT_NAME=' .env
```

- Existe y el conteo es 1: ya está preparado. Reutilízalo, porque los
  contenedores existentes dependen de ese puerto.
- No existe, o el conteo es 0 (copia del principal, chocaría con su proyecto y
  su puerto): genéralo con el mismo script que Orca:

  ```bash
  ORCA_ROOT_PATH="$MAIN_REPO_ROOT" ORCA_WORKTREE_PATH="$PWD" ./bin/orca-setup
  ```

  Si el principal no tiene `.env`, parte de `.env.example`: avisa de que faltan
  secretos por rellenar a mano (`GOOGLE_CLIENT_*`). No los inventes.

Comprueba que no salen los valores por defecto (`portal-pisos`, puerto `3000`):

```bash
docker compose -f docker-compose.dev.yml config | grep -E "^name:|published"
```

Si salen, para y avisa: el `.env` no es el del worktree.

## Fase 3: dependencias

`node_modules` vive en un volumen del contenedor `app`: no hace falta `npm ci`
en el host para levantar el stack. Fuera de Docker, `npm ci` solo si el usuario
lo ordena.

## Fase 4: contenedores

Mira con `docker ps` que no hay stack previo y que el puerto está libre.
Primer arranque, por orden del usuario:

```bash
./bin/dev && ./bin/migrate
```

`./bin/dev` hace `up -d --build`; `./bin/migrate` ejecuta `npm run db:migrate`
en `app`. Si `podman-compose` se cuelga, no reinicies: `timeout 180 ./bin/dev`,
mira `docker ps` y propón un segundo `./bin/dev`, que solo crea lo que falta.

Salud, solo lectura:

```bash
timeout 15 ./bin/logs --tail 60 app 2>&1 | grep -Ei "ready|error|password authentication"
```

Si sale `password authentication failed` con el `.env` correcto, suele ser un
volumen de `postgres` reutilizado con otra contraseña. No borres volúmenes ni
cambies credenciales sin orden del usuario: se pierden los datos del worktree.

Servicios: `postgres` (16), `app` (Next.js) y `gateway` (nginx, única entrada,
publica `APP_PORT`). Parar sin borrar datos: `./bin/stop`. `down -v` solo lo
hace `workspace-clean` o el usuario.

## Fase 5: comprobaciones

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Para usar el `postgres` de este worktree, ejecútalos en el contenedor:
`docker compose -f docker-compose.dev.yml exec app npm test`. Los E2E
(`npm run test:e2e`) requieren las variables y el Chromium de `AGENTS.md`.
Cita el resultado real; si algo no se pudo ejecutar, dilo.

## Fase 6: informe

Worktree y rama, proyecto Compose, URL `http://localhost:<APP_PORT>`, estado de
`docker ps` y si las migraciones están hechas o pendientes.
