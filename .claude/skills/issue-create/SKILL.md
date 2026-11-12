---
name: issue-create
description: Registra una issue en GitHub (hugovelez16/portal-pisos) con la plantilla que toque (tarea-agente, bug o idea), después de buscar duplicados, con labels tipo/area/prioridad, y la añade al Project en Backlog. Usar cuando el usuario pida crear una issue, apuntar algo o dejar una tarea pendiente, o cuando un agente encuentre algo fuera del alcance de su issue (AGENTS.md regla 10).
---

# issue-create

Convierte una petición o un hallazgo en una issue que otro agente, sin acceso a
esta conversación, pueda trabajar. La referencia de plantillas, labels y
estados es `docs/flujo/issues.md`.

## Reglas

- Todo en español y sin emojis (AGENTS.md regla 11).
- No inventes. Cada ruta y cada regla citada se ha comprobado. Lo que no se
  sabe va en el cuerpo como "Pregunta abierta", y la issue se queda en Backlog.
- Una issue tiene un objetivo y produce un PR. Si no cabe, divídela.
- **Confirmación:**
  - En una sesión interactiva, muestra el borrador (título, labels y cuerpo) y
    espera el OK.
  - Si te invoca un agente desde `issue-work`, por un hallazgo fuera de su
    alcance, créala directamente en Backlog.

## Flujo

### 1. Duplicados

```bash
gh issue list --repo hugovelez16/portal-pisos --state all --search "<palabras clave>" --json number,title,state
```

- Si existe una equivalente abierta, añade la información con
  `gh issue comment <n> --body-file <fichero>` y devuelve su número.
- Si existe cerrada, cítala en el cuerpo.

### 2. Plantilla

| Caso | Plantilla | Cuerpo |
|---|---|---|
| Trabajo concreto que puede hacer un agente | `tarea-agente.yml` | Secciones `### Objetivo`, `### Contexto a leer`, `### Reglas afectadas`, `### Criterios de aceptación`, `### Fuera de alcance`, `### Ficheros probables` |
| Algo roto | `bug.yml` | `### Pasos`, `### Esperado`, `### Obtenido`, `### Entorno` |
| Idea sin refinar o futura | `idea.yml` | `### Problema`, `### Propuesta`, `### Prioridad sugerida` |

En "Contexto a leer" van rutas exactas, por ejemplo
`docs/dominio/borrador-modelo.md#inmueble-property`, nunca "docs/".

### 3. Título y labels

- Título: `<tipo>(<ámbito>): <descripción en español>`.
- Labels: un `tipo/*`, al menos un `area/*` y un `prioridad/*`.
- Milestone `v1` solo si entra en la primera release (`docs/producto/vision.md`).

### 4. Registro

Escribe el cuerpo en un fichero del scratchpad y crea la issue:

```bash
gh issue create --repo hugovelez16/portal-pisos \
  --title "<título>" --body-file <fichero> \
  --label "tipo/<x>" --label "area/<y>" --label "prioridad/<z>" [--milestone v1]
scripts/project-estado.sh <n> "Backlog"
```

### 5. Informe

Devuelve el número, el título y la URL. Si le falta algo para estar "Listo
para agente" (`docs/flujo/issues.md`), enuméralo.
