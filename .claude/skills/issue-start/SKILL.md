---
name: issue-start
description: Lanza una issue en "Listo para agente" - crea con Orca su worktree y su rama desde origin/develop y arranca un agente Claude con /issue-work <n>. Se ejecuta desde el checkout principal. Usar con "/issue-start <n>".
disable-model-invocation: true
---

# issue-start

Una issue equivale a un worktree, una rama y un agente. Los comandos de
referencia están en `docs/flujo/orca.md`.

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

### 2. Nombre de la rama

`<tipo>/<n>-<descripcion>`:

- `<tipo>` sale de la label `tipo/*`.
- `<descripcion>` sale del título: en español, en minúsculas, con guiones, sin
  tildes ni caracteres especiales y con 5 palabras como máximo.
- Ejemplo: `docs/7-reglas-inmueble`.

Nombre del worktree: `<n>-<descripcion>`.

### 3. Worktree y agente

```bash
ORCA="${ORCA_CLI_COMMAND:-orca-ide}"
git fetch origin
$ORCA worktree create \
  --repo path:/home/usuario/00_datos/portal-pisos \
  --name <n>-<descripcion> --no-parent \
  --base-branch origin/develop --branch <tipo>/<n>-<descripcion> \
  --issue <n> --agent claude --prompt "/issue-work <n>" --json
```

- Desde F3, cuando exista `orca.yaml`, añade `--setup run`.
- Si el comando falla, lee `$ORCA worktree create --help` y corrige los flags.
  No reintentes a ciegas. Si la respuesta habla de `--retry-launch`, sigue sus
  instrucciones.

### 4. Estado

```bash
scripts/project-estado.sh <n> "En curso"
gh issue comment <n> --repo hugovelez16/portal-pisos \
  --body "En curso. Rama <tipo>/<n>-<descripcion>, worktree <ruta del JSON>."
```

### 5. Informe

Devuelve la rama, la ruta del worktree (del JSON de Orca) y el estado del
agente. Lo que sigue lo hace el agente con `/issue-work <n>`.

## Sin Orca

Si `orca-ide` no está disponible, usa el bloque "Sin Orca" de
`docs/flujo/orca.md` y dile al usuario que abra `claude "/issue-work <n>"` en
el worktree.
