---
name: issue-start
description: Lanza una issue en "Listo para agente" - crea con Orca su worktree y su rama desde origin/develop y arranca un agente Claude con /issue-work <n>. Se ejecuta desde el checkout principal. Usar con "/issue-start <n>".
disable-model-invocation: true
---

# issue-start

Una issue equivale a un worktree, una rama y un agente. Comandos en
`docs/flujo/orca.md`.

## Entrada

`<n>`: número de la issue.

## Flujo

### 1. Puerta de entrada (solo lectura)

```bash
gh issue view <n> --repo hugovelez16/portal-pisos --json number,title,labels,state,body
```

Para si se cumple cualquiera de estas condiciones, e informa sin cambiar
nada:

- La issue está cerrada.
- No está en "Listo para agente". Compruébalo en el Project con
  `gh project item-list`.
- Tiene la label `bloqueada`.
- Le falta alguna sección obligatoria de `tarea-agente`.
- Ya hay 2 issues en "En curso" en el Project (`gh project item-list`):
  informa de cuáles son.

Si la issue comparte "Ficheros probables" (salvo `CHANGELOG.md`) con alguna
en "En curso", avisa en el informe antes de lanzar.

### 2. Nombre de la rama

`<tipo>/<n>-<descripcion>`:

- `<tipo>` sale de la label `tipo/*`.
- `<descripcion>` sale del título: en español, en minúsculas, con guiones, sin
  tildes ni caracteres especiales y con 5 palabras como máximo.
- Ejemplo: `docs/7-reglas-inmueble`.

Nombre del worktree: `<n>-<descripcion>`.

### 3. Worktree y agente

Modelo: `sonnet` por defecto, `opus` si la issue tiene la label
`modelo/opus`. Esfuerzo siempre `medium`.

```bash
ORCA="${ORCA_CLI_COMMAND:-orca-ide}"
git fetch origin
$ORCA worktree create \
  --repo path:/home/usuario/00_datos/portal-pisos \
  --name <n>-<descripcion> --no-parent \
  --base-branch origin/develop --branch <tipo>/<n>-<descripcion> \
  --issue <n> --agent claude --model <sonnet|opus> --effort medium \
  --setup run --prompt "/issue-work <n>" --json
```

- `--setup run` ejecuta `bin/orca-setup` (ver `docs/flujo/orca.md`).
- Si el comando falla, lee `$ORCA worktree create --help` y corrige los flags.
  No reintentes a ciegas. Si habla de `--retry-launch`, sigue sus instrucciones.

### 4. Comprobar que el agente recibió el prompt

`launch.prompt.outcome: "handed-to-terminal"` no garantiza que Claude haya
recibido el prompt, y `launch.outcome.handle` puede apuntar a una terminal ya
terminada. No te fíes del JSON de `worktree create`.

1. Localiza la terminal viva del worktree. Usa el handle de la fila con
   `status` `running`:

   ```bash
   $ORCA terminal list --worktree path:<ruta del JSON> --json
   ```

2. Lee lo que muestra:

   ```bash
   $ORCA terminal read --terminal <handle> --screen --json
   ```

3. Si `/issue-work <n>` aparece, el agente arrancó: sigue a "5. Estado".
4. Si no aparece, reenvíalo:

   ```bash
   $ORCA terminal send --terminal <handle> --text "/issue-work <n>" \
     --enter --wait-submit 20 --json
   ```

   La respuesta tiene que incluir `turn_started`. Si no, vuelve a leer la
   pantalla. No reenvíes a ciegas.
5. Si sigue sin arrancar, no des la issue por lanzada: no ejecutes "5.
   Estado" y di en el informe que no arrancó, con el handle y la última
   pantalla leída.

### 5. Estado

```bash
scripts/project-estado.sh <n> "En curso"
gh issue comment <n> --repo hugovelez16/portal-pisos \
  --body "En curso. Rama <tipo>/<n>-<descripcion>, worktree <ruta del JSON>."
```

### 6. Informe

Devuelve la rama, la ruta del worktree (del JSON de Orca), el modelo, el
handle de la terminal y el estado del agente: arrancado al primer intento,
tras reenviar el prompt o no arrancado, y los avisos de ficheros compartidos.

## Sin Orca

Si `orca-ide` no está disponible, usa el bloque "Sin Orca" de
`docs/flujo/orca.md` y dile al usuario que abra `claude "/issue-work <n>"` en
el worktree.
