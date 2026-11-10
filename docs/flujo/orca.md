# Flujo con Orca

Una issue equivale a un worktree, una rama, un agente y un PR.

## CLI

- Fuera de las terminales de Orca, la CLI es `orca-ide`, o
  `$ORCA_CLI_COMMAND` si está definida.
- En Linux, `orca` a secas es el lector de pantalla de GNOME.
- Dentro de las terminales de Orca, `orca` funciona.

En los ejemplos, `ORCA="${ORCA_CLI_COMMAND:-orca-ide}"`.

## Dónde viven los worktrees

Siempre fuera del checkout del repo (`/home/usuario/00_datos/portal-pisos`).
Nunca dentro de él.

| Cómo se crea | Dónde |
|---|---|
| Orca (`/issue-start`) | El directorio de worktrees configurado en los ajustes de Orca |
| Terminal, sin Orca | `/home/usuario/00_datos/portal-pisos.worktrees/<n>-<descripcion>` |

El checkout principal se queda siempre en `develop` y solo se usa para
sincronizar (`/daily-sync`) y para lanzar issues (`/issue-start`).

## Configuración (una vez)

```bash
$ORCA repo add --path /home/usuario/00_datos/portal-pisos
$ORCA repo set-base-ref --repo path:/home/usuario/00_datos/portal-pisos --ref origin/develop
```

Comprueba los flags con `$ORCA repo add --help` y
`$ORCA repo set-base-ref --help` si fallan.

## Ciclo de una issue

1. **Lanzar** (skill `/issue-start <n>`, desde el checkout principal):

   ```bash
   git fetch origin
   $ORCA worktree create \
     --repo path:/home/usuario/00_datos/portal-pisos \
     --name <n>-<descripcion> \
     --no-parent \
     --base-branch origin/develop \
     --branch <tipo>/<n>-<descripcion> \
     --issue <n> \
     --agent claude \
     --model <sonnet|opus> \
     --effort medium \
     --prompt "/issue-work <n>" \
     --json
   ```

   Comprueba que el agente recibió el prompt. `handed-to-terminal` no lo
   garantiza, y el handle del JSON puede ser de una terminal ya terminada:

   ```bash
   $ORCA terminal list --worktree path:<ruta-del-worktree> --json
   $ORCA terminal read --terminal <handle> --screen --json
   # Solo si /issue-work <n> no aparece en la pantalla:
   $ORCA terminal send --terminal <handle> --text "/issue-work <n>" \
     --enter --wait-submit 20 --json
   ```

   El `<handle>` es el de la terminal con `status` `running`. La respuesta de
   `send` tiene que incluir `turn_started`. Si el agente no arranca, la issue
   no se da por lanzada y no se mueve a "En curso".

   Si arrancó:

   ```bash
   scripts/project-estado.sh <n> "En curso"
   ```

   - En F0, F1 y F2 no se pasa `--setup run`, porque todavía no hay
     `orca.yaml`. Se añade en F3.
   - Modelo: `sonnet` con esfuerzo `medium` por defecto. `opus` (también con
     `medium`) solo si la issue tiene la label `modelo/opus`.
   - Como máximo 2 issues en "En curso" a la vez. `/issue-start` para si ya
     hay 2. Dos issues en paralelo no deben compartir "Ficheros probables",
     salvo `CHANGELOG.md`.
   - El agente arranca en bypass permissions. Los hooks de
     `.claude/settings.json` siguen activos y son la barrera.

2. **Trabajar:** el agente sigue `/issue-work <n>`: plan, TDD, verificación,
   `reviewer`, PR a `develop` y merge si procede.

3. **Otro agente en el mismo worktree** (por ejemplo, para revisar):

   ```bash
   $ORCA agent launch --agent claude --worktree path:<ruta-del-worktree> --prompt "<encargo>" --json
   ```

4. **Reanudar un agente cortado** (límite de uso, sesión cerrada o
   interrupción con Esc). El trabajo no se pierde: `/issue-work` deja
   commits locales `wip(<ámbito>): <fase>` y, al arrancar, detecta el estado
   (commits `wip`, cambios sin commit, rama en el remoto, PR, comentarios) y
   continúa desde ahí. Dos opciones:
   - En la terminal del agente, si sigue abierta: escribe `continúa`.
   - En una terminal nueva del mismo worktree: `claude "/issue-work <n>"`
     (con Orca, `$ORCA agent launch --worktree path:<ruta-del-worktree>
     --prompt "/issue-work <n>"`).

   Para parar a un agente sin perder nada, escríbele `pausa`: deja un
   checkpoint y un comentario en la issue con la fase y el siguiente paso.
   Los `wip` no se suben: antes del push se componen en commits atómicos, y
   el squash merge absorbe el resto. No reanudes en otro worktree: los `wip`
   solo existen en el local.

5. **Limpiar:** archiva el worktree desde Orca. Desde F3, `bin/orca-archive`
   baja el compose del worktree con `down -v`.

6. **Actualizar** el checkout principal: `/daily-sync`.

## Sin Orca (terminal pura)

```bash
git fetch origin
git worktree add --no-track -b <tipo>/<n>-<descripcion> \
  ../portal-pisos.worktrees/<n>-<descripcion> origin/develop
cd ../portal-pisos.worktrees/<n>-<descripcion>
claude "/issue-work <n>"
```

Limpieza:

```bash
git worktree remove ../portal-pisos.worktrees/<n>-<descripcion>
git branch -D <tipo>/<n>-<descripcion>
```

`-D` porque el squash merge deja la rama sin fusionar a ojos de git. Úsalo
solo después de confirmar que el PR está fusionado.
