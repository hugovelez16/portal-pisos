# Spec: base del proyecto portal-pisos (fase F0)

- Fecha: 2026-11-09
- Estado: PENDIENTE DE REVISIÓN POR EL USUARIO
- Fuentes: `docs/preguntas-abiertas.md` (decisiones D1 a D29) y
  `docs/dominio/borrador-modelo.md`.

## 1. Objetivo

Dejar listo un repo en el que agentes de IA (Claude Code lanzado con Orca)
puedan trabajar con un contexto acotado. Cada tarea es una issue de GitHub que
dice qué leer. Las reglas están en Markdown corto con IDs que se pueden citar.
El ciclo issue -> worktree -> PR -> merge -> despliegue está automatizado con
skills.

F0 no incluye código de la aplicación. El código entra en F3 (D28).

## 2. Contexto del producto (resumen)

SaaS con registro abierto para propietarios de inmuebles. Cada usuario
registra:

- sus pisos;
- los contratos de servicio de cada piso (agua, luz, seguro, comunidad…), con
  su histórico;
- una agenda de contactos;
- inquilinos y contratos de alquiler;
- movimientos (ingresos y gastos), con el cobro del alquiler desglosado en
  líneas.

Los documentos se guardan como enlaces. Hay un panel de admin que solo ve
metadatos. Detalle completo en las decisiones D1 a D29 y en el borrador de
dominio.

## 3. Hoja de ruta (D28)

| Fase | Entregable | Cómo se trabaja |
|---|---|---|
| F0 | Repo, base documental, skills, configuración de GitHub y backlog inicial | Sesión principal con el usuario. Es lo que cubre este spec |
| F1 | `docs/dominio/<agregado>.md`, con reglas que tienen ID | Issue -> rama -> PR (solo docs) |
| F2 | Diseño en Figma: tokens, componentes shadcn y pantallas en móvil y escritorio | MCP de Figma; revisa el usuario |
| F3 | Bootstrap de código desde `microapp-template`, adaptado | Primer PR de código |
| F4 | Funcionalidades por agregado | Orca: una issue y un worktree por tarea |
| F5 | Release v1: legal, backups y PR `develop` -> `main` | El merge lo hace el usuario |

## 4. Repositorio GitHub

- `hugovelez16/portal-pisos`, **privado** (D19). Se crea vacío, sin template
  (D2).
- El primer commit en `main` contiene solo la definición: este spec, las
  preguntas y el borrador de dominio. `develop` se crea a partir de él. El
  resto de F0 (sección 5) llega a `develop` mediante el PR de la issue #1.
- **Protección: SOLO LOCAL.** El plan Free de GitHub no permite proteger ramas
  ni usar rulesets en repos privados. Se comprobó el 2026-11-09 y la respuesta
  fue "Upgrade to GitHub Pro or make this repository public". El usuario eligió
  repo privado con protección local. Las garantías son:
  - Los hooks de Claude de la sección 7.3:
    - prohíben editar en `main` o `develop`;
    - prohíben `git push` a `main` o `develop` y cualquier force-push;
    - prohíben `gh pr merge` si la base es `main` o si algún check no está en
      verde.
  - Un hook git `pre-push` versionado en `.githooks/` que rechaza el push
    directo a `main` o `develop` desde esta máquina, también fuera de Claude.
  - Límite asumido: GitHub no impide nada en el servidor. Un push desde otra
    máquina o un merge desde la web saltan las protecciones. Si se pasa a
    GitHub Pro, se añade la protección real (issue futura).
- **Merge:** squash hacia `develop` y merge commit de `develop` a `main`. Se
  activa "Automatically delete head branches".
- **Labels:**
  - `tipo/{feat,fix,docs,chore,refactor,test,ci}`
  - `area/{dominio,frontend,backend,infra,diseno,flujo,legal}`
  - `prioridad/{alta,media,baja}`
  - `bloqueada`
  - Se borran las labels por defecto.
- **Project** "portal-pisos", con columnas Backlog, Listo para agente, En
  curso, En revisión y Hecho.
- **Milestones:** `v1`.
- **Plantillas** (`.github/ISSUE_TEMPLATE/`, formularios YAML):
  - `tarea-agente.yml`, con campos obligatorios: Objetivo, Contexto a leer
    (rutas y secciones), Reglas afectadas (IDs), Criterios de aceptación
    (checklist que se pueda verificar), Fuera de alcance y Ficheros probables.
  - `bug.yml`: pasos, esperado, obtenido y entorno (dev o prod, con versión).
  - `idea.yml`: problema, propuesta y prioridad sugerida. Las ideas no van
    directas a un agente; antes pasan por triage.
  - `config.yml`, con issues en blanco desactivadas.
- **`.github/pull_request_template.md`:** `Closes #n`, qué cambia, reglas
  afectadas, cómo se ha verificado (comandos y resultado) y entrada de
  CHANGELOG añadida.
- **CI en F0:** `.github/workflows/ci.yml`. Corre en PR a `main` y a
  `develop`. Un job, `base`, que ejecuta tres cosas:
  - `markdownlint-cli2`;
  - una comprobación de enlaces relativos (lychee en modo `--offline`);
  - `node --test tests/`, con los tests de los hooks y de la estructura de las
    skills.

  Es el check que comprueba el hook `guardas-git` antes de dejar hacer merge.
  Las acciones van fijadas por SHA.
- **Secretos:** ninguno en F0. Los de Komodo y GHCR entran en F3.

## 5. Ficheros de F0 (D29)

```text
AGENTS.md
CLAUDE.md                         -> @AGENTS.md
CHANGELOG.md                      -> Keep a Changelog, sección [Unreleased]
README.md                         -> qué es, estado y enlace a docs/README.md
.gitignore                        -> .env*, node_modules, .worktrees, etc.
.markdownlint-cli2.jsonc
docs/README.md                    -> índice y "cuándo leer cada cosa"
docs/producto/vision.md
docs/producto/glosario.md
docs/dominio/borrador-modelo.md   -> se mantiene hasta que F1 lo divida
docs/decisiones/ADR-0001..0010
docs/arquitectura/capas.md
docs/arquitectura/infra.md
docs/flujo/git.md
docs/flujo/issues.md
docs/flujo/orca.md
docs/diseno/README.md             -> se rellena en F2
docs/preguntas-abiertas.md        -> se queda solo con lo pendiente
docs/specs/                       -> este spec y los siguientes
docs/planes/                      -> los planes de implementación
.claude/settings.json             -> hooks y permisos del proyecto
.claude/hooks/*.mjs
.claude/agents/reviewer.md
.claude/skills/<skill>/SKILL.md
.github/...                       -> sección 4
```

### 5.1 `AGENTS.md` (máximo unas 150 líneas)

Secciones:

1. **Qué es:** 3 líneas y enlace a `docs/producto/vision.md`.
2. **Estado y fase actual.** Se actualiza al cambiar de fase.
3. **Mapa de docs:** qué leer según el tipo de tarea. No copia su contenido.
4. **Stack y comandos.** En F0 solo hay comandos de documentación; en F3 se
   amplía.
5. **Reglas numeradas, que se pueden citar:**
   1. **Contexto.** Lee solo la issue, este fichero y el contexto que la issue
      cite. Si falta contexto, pídelo en la issue y no explores todo el repo.
   2. **Ramas.** Nunca trabajes en `main` ni en `develop`. Las ramas son
      `<tipo>/<n>-<descripcion-en-español>`.
   3. **Commits.** Conventional Commits en español:
      `<tipo>(<ámbito>): <resumen en imperativo>`. Código e identificadores en
      inglés. UI y docs en español.
   4. **PR.**
      - Siempre a `develop`, con `Closes #n` y con su línea en `[Unreleased]`
        del CHANGELOG.
      - No se toca la versión (D26).
   5. **Merge.**
      - El agente solo hace merge a `develop`, y solo si se cumplen las dos
        condiciones: checks en verde y `reviewer` sin hallazgos bloqueantes.
      - A `main` nunca.
   6. **Dominio.**
      - Toda regla de negocio vive en `docs/dominio/` con un ID.
      - El código y los tests citan ese ID.
      - Si una regla no existe o es ambigua, se para y se pregunta en la issue.
   7. **Aislamiento.** Toda consulta a datos de usuario filtra por `owner_id`
      de la sesión (D9). Un fallo aquí es bloqueante.
   8. **Secretos.** No se leen ni se imprimen `.env` ni tokens.
   9. **Verificación.** No se afirma nada sin haber ejecutado el comando y
      citar su resultado.
   10. **Alcance.** Nada de funcionalidades, abstracciones ni refactors que la
       issue no pida. Las ideas nuevas se apuntan con `/issue-create`.
   11. **Formato.** Sin emojis. Los logs usan los prefijos `[INFO]`,
       `[WARNING]` y `[ERROR]`.
   12. **Docs vivos.**
       - Si una decisión cambia, se actualiza su ADR en el mismo PR.
       - Ningún fichero de dominio pasa de unas 200 líneas.
6. **Flujo con agentes:** 7 pasos del ciclo (sección 6) y enlace a
   `docs/flujo/orca.md`.
7. **Cómo dar contexto a un subagente:** se le pasa el texto de las reglas y
   las rutas exactas, nunca "lee docs/".

### 5.2 ADRs (agrupan D1 a D29)

| ADR | Tema | Decisiones |
|---|---|---|
| 0001 | Stack y base de código | D2, D3, D21 |
| 0002 | Usuarios, aislamiento y admin | D4, D9, D14, D15 |
| 0003 | Autenticación | D7 |
| 0004 | Email | D8, D10 |
| 0005 | Documentos como enlaces | Q2 del borrador |
| 0006 | Ramas, PR y merge | D5, D6, D25 |
| 0007 | Versionado | D26 |
| 0008 | Infraestructura y red | D16, D17, D19 |
| 0009 | Backups | D18 |
| 0010 | Diseño, UI y tema | D20, D22, D23 |

Formato de cada ADR: Contexto, Decisión, Consecuencias y Estado. Unas 40
líneas como máximo.

Las decisiones de producto (D11 pagos, D12 RGPD, D13 nombre) van a
`docs/producto/vision.md`. Las de flujo (D24, D27, D29) van a `docs/flujo/`.

### 5.3 `docs/flujo/*`

- **`git.md`**:
  - Ramas.
  - Formato de commit.
  - Tipos de merge.
  - Versionado según D26, con un ejemplo numérico:
    1. `develop` empieza en `0.3.0`.
    2. Las builds de dev salen como `0.3.0-dev.17`.
    3. La release es `0.3.0`.
    4. Después, `develop` pasa a `0.4.0`.
- **`issues.md`**: labels, columnas del Project, plantillas y cuándo una issue
  está lista para un agente.
- **`orca.md`**:
  - El ciclo completo, con los comandos literales.
  - En Linux, fuera de las terminales de Orca, se usa `orca-ide` o
    `$ORCA_CLI_COMMAND`, porque `orca` a secas es el lector de pantalla.
  - Base `origin/develop`.
  - Renombrado de la rama.
  - Cómo se trabaja sin Orca (`git worktree add`).

## 6. Ciclo de trabajo

1. `/issue-create`: la issue entra en Backlog.
2. `/issue-triage`: se completa el contexto, las reglas y los criterios, y la
   issue pasa a "Listo para agente".
3. `/issue-start <n>`, desde la sesión principal:
   1. Crea el worktree con Orca desde `origin/develop`.
   2. Pone la rama `<tipo>/<n>-<desc>`.
   3. Lanza el agente con `/issue-work <n>`.
   4. Mueve la tarjeta a "En curso".
4. `/issue-work <n>`, dentro del worktree:
   1. Lee la issue, `AGENTS.md` y el contexto que cita.
   2. Hace un plan.
   3. Implementa con TDD.
   4. Verifica (en F0 y F1, `markdownlint`; desde F3, también lint,
      typecheck y tests).
   5. Lanza el subagente `reviewer`.
   6. Hace commit, push y abre el PR con su línea de CHANGELOG.
   7. Mueve la tarjeta a "En revisión".
5. **Merge del agente** (D25):
   - Con los checks en verde y `reviewer` sin hallazgos bloqueantes, hace
     `gh pr merge --squash` a `develop`.
   - Si no, comenta en el PR qué falla y lo deja abierto.
6. **Limpieza:** se archiva en Orca (`bin/orca-archive` desde F3) o se usa
   `/workspace-clean`.
7. `/release`: PR de `develop` a `main`. El merge lo hace el usuario.

## 7. Skills, agentes y hooks

### 7.1 Skills (`.claude/skills/`)

Cada skill tiene unas 120 líneas como máximo. Las que tocan git o GitHub llevan
`disable-model-invocation: true`, así que solo se ejecutan cuando el usuario o
otra skill las invoca de forma explícita.

| Skill | Origen | Qué hace | Salvaguardas |
|---|---|---|---|
| `issue-create` | poc-portal `issue-create`, pasada de Forgejo a `gh` | Busca duplicados (`gh issue list --search`), rellena la plantilla, pone labels y añade la issue al Project | Muestra el borrador y espera confirmación antes de crear |
| `issue-triage` | poc-portal `issue-triage`, pasada a `gh` | Revisa el Backlog, completa las issues y las pasa a "Listo para agente" si tienen contexto, reglas y criterios | No cambia el alcance sin preguntar |
| `issue-start` | nueva (flujo Orca de saas-ski-portal §11) | Worktree con Orca desde `origin/develop`, renombra la rama y lanza el agente | Comprueba que la issue está en "Listo para agente" |
| `issue-work` | nueva (poc-portal `issue-work` + `dev-loop`) | Ciclo del paso 4 y merge condicionado del paso 5 | Máximo 3 vueltas de corrección; si no termina, informe en el PR y para |
| `smart-commit` | saas-ski-portal | Commits atómicos en español | Nunca en `main` ni en `develop` |
| `smart-pr` | saas-ski-portal `smart-pr` + `smart-push` | Push con `-u` y PR a `develop` usando la plantilla | Nunca `--force` |
| `daily-sync` | saas-ski-portal | `fetch --prune` y `pull --ff-only` | Solo fast-forward |
| `release` | nueva | PR `develop` -> `main`: fija la versión y pasa `[Unreleased]` a la versión en el CHANGELOG. Después del merge del usuario, sube `develop` a la siguiente versión | Nunca hace el merge |
| `workspace-dev`, `workspace-clean` | saas-ski-portal | Levantar y limpiar el entorno de un worktree | Entran en F3 junto con el compose |

### 7.2 Agente `reviewer` (`.claude/agents/reviewer.md`)

- Herramientas de solo lectura: Read, Grep, Glob y Bash restringido a `git
  diff`/`log`.
- Recibe el número de la issue y el diff. Comprueba:
  1. Los criterios de aceptación de la issue.
  2. Las reglas citadas: que se cumplan y que los tests citen su ID.
  3. El filtro por `owner_id` (regla 7).
  4. Que no haya secretos.
  5. Que el alcance sea el de la issue (regla 10).
  6. El CHANGELOG.
- Devuelve un veredicto `APTO` o `NO APTO` y la lista de hallazgos con la
  etiqueta `[BLOQUEANTE]` o `[MENOR]`. Solo un `APTO` permite el merge.

### 7.3 Hooks (`.claude/settings.json`)

- `proteger-ramas.mjs` (de poc-portal): PreToolUse en Edit/Write. Rechaza la
  edición si la rama actual es `main` o `develop`.
- `bloquear-env.mjs`: PreToolUse en Read y Bash. Rechaza las lecturas de
  `.env*` excepto `.env.example`.
- `guardas-git.mjs`: PreToolUse en Bash. Rechaza:
  - `git push` cuyo destino sea `main` o `develop`;
  - `git push` con `--force`, `-f`, `--force-with-lease` o un refspec `+`;
  - `gh pr merge` cuando la base del PR es `main`
    (`gh pr view <n> --json baseRefName`);
  - `gh pr merge` cuando algún check no está en `pass`
    (`gh pr checks <n> --json bucket`).
- `.githooks/pre-push`: hook git que se activa con
  `git config core.hooksPath .githooks`. Rechaza el push de las refs
  `refs/heads/main` y `refs/heads/develop`.

## 8. Backlog inicial (issues que se crean en F0)

Milestone `v1`:

- **F1:** una issue `tipo/docs` + `area/dominio` por agregado:
  1. Inmueble.
  2. Contrato de servicio.
  3. Contacto.
  4. Inquilino y contrato de alquiler.
  5. Movimiento, cobro y categoría.
  6. Usuario, admin y RGPD.
- **F2:** tokens y componentes en Figma; pantallas principales.
- **F3:**
  - Bootstrap desde microapp-template.
  - Gateway nginx.
  - CI de código.
  - Workflows `deploy-dev` y `deploy-prod` con versión `-dev.N`.
  - Orca setup y archive.
  - Skills `workspace-*`.
- **F5:**
  - Textos legales.
  - Backups `pg_dump` al NAS.
  - Decidir el responsable del tratamiento.

Sin milestone (futuro), cada una con `prioridad/baja`:

- Subida de ficheros.
- Compartir inmuebles y copropiedad.
- Apuntes recurrentes.
- Préstamo hipotecario.
- Fiscalidad.
- Multimoneda.
- Avisos por email.
- Suplantación con auditoría.
- Proveedor de email transaccional.
- Nombre comercial y dominio.
- Copia de backups fuera de casa.
- Pasarela de pago (Vesotel).
- Protección de ramas en el servidor (requiere GitHub Pro).

## 9. Criterios de aceptación de F0

1. `gh repo view hugovelez16/portal-pisos` muestra el repo privado, con `main`
   y `develop`.
2. `node --test tests/` pasa. Esos tests prueban que los hooks rechazan:
   - editar en `main` o en `develop`;
   - el push a `main` o a `develop`, y el force-push;
   - el merge con base `main` o con checks que no estén en verde;
   - la lectura de `.env`.
3. `.githooks/pre-push` rechaza las refs `main` y `develop`. Se prueba en
   `tests/hooks/pre-push.test.mjs`, y `git config --get core.hooksPath`
   devuelve `.githooks`.
4. El PR de F0 a `develop` pasa el check `base` y el agente hace squash merge a
   `develop`.
5. Existen las labels, el Project con sus 5 columnas, el milestone `v1` y las
   3 plantillas.
6. Están creadas las issues de la sección 8.
7. `AGENTS.md` tiene 150 líneas o menos y `markdownlint` pasa sin errores.
8. Prueba en frío: una sesión nueva de Claude, sin más contexto, sabe explicar
   en qué fase está el proyecto y qué hacer para empezar la issue de F1 de
   "Inmueble" leyendo solo `AGENTS.md` y lo que este enlaza.

## 10. Fuera de alcance de F0

- Código de la aplicación, `package.json`, compose y Dockerfile (van en F3).
- Secretos de GitHub y configuración de Komodo (F3).
- Figma (F2).
- Reglas de dominio definitivas (F1).
