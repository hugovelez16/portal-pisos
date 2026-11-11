---
name: workspace-clean
description: Cierra un worktree aislado tras fusionar su PR o al descartarlo, tanto si lo creó Orca como si se creó a mano. Audita lo que se perdería, pide confirmación, apaga y purga sus contenedores y volúmenes, elimina el worktree y limpia la rama local. Usar cuando el usuario pida limpiar, cerrar, apagar o eliminar un workspace o worktree.
disable-model-invocation: true
---

# workspace-clean

Cierra un worktree liberando contenedores, volúmenes, puerto y rama local sin
perder trabajo. Es destructiva: cada paso irreversible exige confirmación
expresa del usuario en esta ejecución. Contexto en `docs/flujo/orca.md`.

## Reglas

- Sin emojis.
- Nunca borres `main` ni `develop`, ni el checkout principal.
- No ejecutes con el directorio de trabajo dentro del worktree a borrar: antes
  `ExitWorktree` (`action: "keep"`) o `cd` a la raíz del checkout principal.
- Prohibidos `--force`, `rm -rf` y `git branch -D` salvo orden expresa del
  usuario tras ver la auditoría de la Fase 1.
- Sin commit, push ni PR por iniciativa propia. Si la rama tiene trabajo sin
  integrar, avisa; no lo guardes por tu cuenta.
- Si lo gestiona Orca, es preferible archivarlo desde Orca: su `scripts.archive`
  (`./bin/orca-archive`) ya baja el stack con `down -v`. Esta skill sirve para
  worktrees creados a mano y para limpiar lo que Orca no borró. No ejecutes
  ambos sobre el mismo worktree sin comprobar antes que el otro no lo hizo ya.

## Fase 1: identificar y auditar (solo lectura)

```bash
MAIN_REPO_ROOT=$(git worktree list --porcelain | sed -n '1s/^worktree //p')
cd "$MAIN_REPO_ROOT"
git worktree list
WT="${MAIN_REPO_ROOT}.worktrees/<nombre>"   # o la ruta que muestre git worktree list
BRANCH=$(git -C "$WT" branch --show-current)
git -C "$WT" status -s
git fetch --prune origin
git -C "$WT" log origin/develop..HEAD --oneline
git branch --merged origin/develop | grep -w "$BRANCH" || echo "rama NO fusionada en develop"
git branch -vv | grep -w "$BRANCH"
```

Usa siempre la ruta de `git worktree list`: si lo creó Orca, no está bajo
`$MAIN_REPO_ROOT.worktrees`.

`git fetch --prune` marca como `gone` el upstream de las ramas cuyo remoto ya
se borró. Una rama `gone` con `git log origin/develop..HEAD` vacío está
integrada. Cuidado con el squash merge: el contenido está en `develop` pero los
commits no, y `git branch --merged` no los detecta. Entonces muestra el PR
fusionado como prueba (`gh pr list --state merged --head "$BRANCH"`).

Presenta al usuario:

- cambios sin commit (se perderían con el worktree);
- commits que no están en `develop` (se perderían con la rama local si no hay
  copia remota);
- si la rama figura fusionada;
- qué se destruye: contenedores y volúmenes del proyecto Compose del worktree
  (incluida su base de datos), el directorio del worktree y la rama local.

Pide confirmación expresa ("¿Procedo con el cierre de <nombre>?"). Con trabajo
sin integrar, avisa de que hay que guardarlo primero o descartarlo solo si el
usuario lo dice claro.

## Fase 2: apagar y purgar contenedores

Solo tras la confirmación. El `.env` del worktree fija el proyecto Compose:

```bash
cd "$WT"
docker compose -f docker-compose.dev.yml down -v --remove-orphans
cd "$MAIN_REPO_ROOT"
```

Es lo que hace `./bin/orca-archive`. Comprueba con `docker ps -a` que no quedan
contenedores del proyecto (`COMPOSE_PROJECT_NAME` empieza por `portal_pisos_`).

Sin `docker-compose.dev.yml` o `.env`, omite este paso: sin `.env` propio,
Compose usaría el proyecto por defecto (`portal-pisos`) y podría tocar el stack
del checkout principal. Avisa.

## Fase 3: eliminar el worktree

```bash
git worktree remove "$WT"
git worktree prune
```

- Sin `--force`. Los ficheros ignorados (`.env`, `node_modules`) no bloquean
  el borrado; los cambios sin commit sí: muéstralos y usa `--force` solo si el
  usuario lo ordena.
- Si falla por permisos (Podman rootless crea ficheros con otro uid):
  `podman unshare rm -rf "<ruta>"` y repite, solo tras la confirmación de la
  Fase 1.

## Fase 4: rama local

Solo con aprobación del usuario.

- Rama fusionada en `origin/develop`: `git branch -d "$BRANCH"`.
- `git branch -d` compara con el upstream y con el `develop` local, no con
  `origin/develop`: con upstream `gone` o `develop` atrasado falla con "not
  fully merged" aunque esté integrada. No saltes a `-D` por inercia. Demuestra
  antes la integración (`git log origin/develop..<rama>` vacío, o el PR
  fusionado) y muéstrasela al usuario. Con esa prueba y su confirmación,
  `git branch -D "$BRANCH"` es seguro. Para evitar `-D`, actualiza `develop` en
  el checkout principal con `git pull --ff-only`.
- Rama no fusionada: muestra de nuevo los commits que se perderían y usa
  `git branch -D` solo si el usuario lo ordena.
- Rama remota: la borra `gh pr merge --delete-branch`. Limpia referencias con
  `git fetch --prune`; no borres remotas sin orden.

## Fase 5: resumen

Worktree eliminado y podado, contenedores y volúmenes del proyecto
`<COMPOSE_PROJECT_NAME>` eliminados, puerto `<APP_PORT>` liberado, rama local
eliminada o conservada.
