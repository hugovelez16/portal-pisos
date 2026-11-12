# Issues y Project

Toda tarea o idea vive como issue en `hugovelez16/portal-pisos`. Nada se queda
apuntado fuera.

## Plantillas (`.github/ISSUE_TEMPLATE/`)

| Plantilla | Uso |
|---|---|
| `tarea-agente.yml` | Trabajo que puede hacer un agente. Campos obligatorios: Objetivo, Contexto a leer, Reglas afectadas, Criterios de aceptación, Fuera de alcance y Ficheros probables |
| `bug.yml` | Error: pasos, qué se esperaba, qué se obtuvo y entorno (dev o prod, con versión) |
| `idea.yml` | Idea sin refinar: problema, propuesta y prioridad sugerida. Pasa por triage antes de ir a un agente |

## Labels

| Familia | Valores |
|---|---|
| `tipo/*` | `feat`, `fix`, `docs`, `chore`, `refactor`, `test`, `ci` |
| `area/*` | `dominio`, `frontend`, `backend`, `infra`, `diseno`, `flujo`, `legal` |
| `prioridad/*` | `alta`, `media`, `baja` |
| `modelo/*` | `opus` |
| otras | `bloqueada` |

Sin label `modelo/*`, `/issue-start` lanza el agente con Sonnet. Pon
`modelo/opus` solo en issues que exigen criterio: redacción de dominio, diseño
o arquitectura con decisiones abiertas.

## Project "portal-pisos"

El campo `Estado` tiene estos valores:

| Estado | Significa | Quién mueve la issue aquí |
|---|---|---|
| Backlog | Apuntada, sin refinar | `/issue-create` |
| Listo para agente | Cumple el criterio de abajo | `/issue-triage` |
| En curso | Tiene worktree y agente | `/issue-start` |
| En revisión | PR abierto | `/issue-work` |
| Hecho | PR fusionado | `/issue-work` después del merge; si no, a mano con `scripts/project-estado.sh` |

Para cambiar el estado: `scripts/project-estado.sh <n> "<Estado>"`.

Usa siempre el campo `Estado`. El campo `Status`, que GitHub crea por defecto,
se ignora: las automatizaciones de GitHub solo lo mueven a él y no a `Estado`.
La vista Board del Project se agrupa por `Estado`.

## Cuándo una issue está lista para un agente

Tiene que cumplir las cuatro condiciones:

1. "Contexto a leer" tiene rutas exactas, y la sección cuando el fichero es
   largo.
2. "Reglas afectadas" tiene IDs (`R-MOV-04`), o "ninguna (solo docs)".
3. Los criterios de aceptación se pueden verificar con un comando o un test.
4. "Fuera de alcance" está relleno.

Milestone: `v1` para todo lo que entra en la primera release. Las issues
futuras van sin milestone y con `prioridad/baja`.
