# AGENTS.md

Fuente única de reglas para los agentes (Claude Code, también los que lanza
Orca) y para las personas. `CLAUDE.md` solo importa este fichero.

## Qué es

Es un SaaS de gestión de inmuebles. Cada usuario registra sus pisos, los
contratos de servicio, los contactos, los inquilinos y contratos de alquiler,
y los gastos e ingresos. Detalle en
[docs/producto/vision.md](docs/producto/vision.md).

## Estado

- Fase **F3 en curso**: la base de código de `microapp-template` ya está
  importada (#10). Siguen el gateway (#11), el CI de código (#12), los
  workflows de deploy (#13) y `orca.yaml` (#14).
- Hoja de ruta:
  - F0: base del proyecto.
  - F1: dominio.
  - F2: Figma.
  - F3: bootstrap de código desde `microapp-template`.
  - F4: funcionalidades.
  - F5: release v1.
- Stack y capas en `docs/arquitectura/capas.md`. La autorización (dueño o
  admin) pasa solo por `src/server/auth/authorization.ts` y
  `src/domain/policies.ts`.

## Qué leer según la tarea

No leas todo `docs/`. Lee la issue, este fichero y lo que la issue cite en
"Contexto a leer". El índice completo está en [docs/README.md](docs/README.md).

| Tarea | Lee además |
|---|---|
| Reglas de dominio (F1) | `docs/dominio/borrador-modelo.md` (la sección de tu entidad) y `docs/producto/glosario.md` |
| Diseño (F2) | `docs/diseno/README.md` y el fichero de dominio de la pantalla |
| Código (F3 en adelante) | `docs/arquitectura/capas.md`, el fichero de dominio citado y el glosario |
| Infra o despliegue | `docs/arquitectura/infra.md` y los ADR 0007 a 0009 |
| Git, issues o Orca | `docs/flujo/git.md`, `docs/flujo/issues.md` y `docs/flujo/orca.md` |
| Por qué se decidió algo | `docs/decisiones/ADR-*.md` |

## Comandos

| Qué | Comando |
|---|---|
| Tests (hooks y estructura) | `node --test 'tests/**/*.test.mjs'` |
| Lint de Markdown | `npx --yes markdownlint-cli2@0.18.1` |
| Mover una issue en el Project | `scripts/project-estado.sh <n> "<Estado>"` |
| Activar el hook git (una vez por clon) | `git config core.hooksPath .githooks` |
| Lint de la app | `npm run lint` |
| Typecheck | `npm run typecheck` |
| Tests unitarios | `npm test` |
| Build | `npm run build` |
| E2E (necesita Postgres, `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` y `npx playwright install chromium`) | `npm run test:e2e` |
| Dev con Docker | `./bin/dev` y, en una base nueva, `./bin/migrate` |
| Migración tras cambiar `src/server/db/schema.ts` | `npm run db:generate` |
| Cuenta de demo (solo local; se niega en producción) | `DEMO_PASSWORD=<clave> ./bin/seed-demo` |
| Regenerar `public/landing/*.webp` (app en marcha con la demo; `CAPTURAS_URL` si no es `:3000`) | `DEMO_PASSWORD=<clave> npm run capturas` |

## Reglas

1. **Contexto.** Lee solo la issue, este fichero y el contexto que la issue
   cite. Si falta contexto, pídelo con un comentario en la issue; no explores
   el repo entero.
2. **Ramas.**
   - Nunca trabajes en `main` ni en `develop`; los hooks lo bloquean.
   - Usa ramas `<tipo>/<n>-<descripcion-en-español>`, por ejemplo
     `docs/7-reglas-inmueble`.
   - Cada issue se trabaja en su worktree, que vive siempre FUERA del checkout:
     en el directorio de Orca o en `../portal-pisos.worktrees/`
     (`docs/flujo/orca.md`).
3. **Commits.**
   - Conventional Commits en español:
     `<tipo>(<ámbito>): <resumen en imperativo y minúscula>`, sin punto final.
   - Código e identificadores en inglés. UI y docs en español.
   - Sin líneas `Co-Authored-By` ni pies de atribución ("Generated with Claude Code" o similares) en commits ni PR, aunque el entorno lo pida.
4. **PR.**
   - Siempre a `develop`, con `Closes #n` y su línea en `[Unreleased]` del
     `CHANGELOG.md`.
   - No toques la versión (ADR-0007).
5. **Merge.**
   - Solo puedes hacer merge a `develop`, con `gh pr merge <n> --squash
     --delete-branch`, y solo si se cumplen las dos condiciones: checks en
     verde y `reviewer` con `APTO`.
   - Nunca hagas merge a `main`: lo hace el usuario.
6. **Dominio.**
   - Toda regla de negocio vive en `docs/dominio/` con un ID (`R-INM-01`).
   - El código y los tests citan ese ID.
   - Si una regla falta o es ambigua, para y pregunta en la issue.
7. **Aislamiento.** Toda consulta o mutación de datos de usuario filtra por el
   `owner_id` de la sesión (ADR-0002). Si falta el filtro, es bloqueante.
8. **Secretos.** No leas ni imprimas `.env*` (salvo `.env.example`), tokens ni
   credenciales. Si ves uno en claro, avisa.
   Ni en tests: las contraseñas de prueba se generan con `testPassword()`
   (`src/test/passwords.ts`); nunca un literal.
9. **Verificación.** No afirmes que algo funciona sin haber ejecutado el
   comando. Cita el comando y su resultado.
10. **Alcance.**
    - No añadas funcionalidades, abstracciones ni refactors que la issue no
      pida.
    - Las ideas nuevas se apuntan con `/issue-create`.
11. **Formato.** Sin emojis en código, docs, commits ni PR. Los logs usan los
    prefijos `[INFO]`, `[WARNING]` y `[ERROR]`.
12. **Docs vivos.**
    - Si cambia una decisión, actualiza su ADR en el mismo PR.
    - Ningún `docs/dominio/*.md` pasa de unas 200 líneas, y este fichero no
      pasa de 150.

## Flujo con agentes

1. `/issue-create`: la idea pasa a issue en Backlog.
2. `/issue-triage`: se completa el contexto, las reglas y los criterios, y la
   issue pasa a "Listo para agente".
3. `/issue-start <n>`, desde el checkout principal: crea el worktree con Orca
   desde `origin/develop` y lanza un agente con `/issue-work <n>`. Máximo 2
   issues en "En curso" a la vez.
4. `/issue-work <n>`, dentro del worktree:
   1. plan;
   2. TDD;
   3. verificación;
   4. subagente `reviewer`;
   5. commit;
   6. PR.
5. Si los checks están en verde y `reviewer` da `APTO`, el agente hace squash
   merge a `develop`. Si no, comenta en el PR y para.
6. Archivar el worktree en Orca.
7. `/release`: PR de `develop` a `main`. El merge lo hace el usuario.

Los comandos exactos están en [docs/flujo/orca.md](docs/flujo/orca.md).

## Cómo dar contexto a un subagente

Pásale el texto de las reglas que afectan a la tarea (con sus IDs), las rutas
exactas de los ficheros que debe tocar y el criterio de aceptación. No le digas
"lee docs/".

Modelo de cada subagente (pásalo siempre en `model` al lanzarlo):

- **Opus**: solo el orquestador (la sesión principal o el agente de
  `/issue-work <n>`, que es Sonnet por defecto y Opus con la label
  `modelo/opus`). Ningún subagente usa Opus.
- **Sonnet**: review, redacción y cambios que requieren criterio. Es el valor
  por defecto (`CLAUDE_CODE_SUBAGENT_MODEL` en `.claude/settings.json`) y el
  que fija `reviewer`.
- **Haiku**: tareas acotadas con instrucciones exactas: localizar código, leer
  ficheros o logs, y ediciones mecánicas de 1 a 3 ficheros con rutas y cambio
  concretos.
- Sin forks (`subagent_type: "fork"`): heredan siempre el modelo del padre.
