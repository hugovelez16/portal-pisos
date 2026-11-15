# Plan de implementación F0: base del proyecto

> **Para agentes que ejecuten este plan:** SUB-SKILL OBLIGATORIA: usa
> `superpowers:subagent-driven-development` o `superpowers:executing-plans` y
> ejecútalo tarea a tarea. Los pasos llevan casillas (`- [ ]`) para marcar el
> progreso.

**Objetivo:** dejar `hugovelez16/portal-pisos` (privado) con la base
documental, los hooks de protección local, las skills del ciclo
issue -> Orca -> PR, la configuración de GitHub y el backlog inicial.

**Arquitectura:** solo Markdown, scripts Node 22 sin dependencias (hooks y
tests con `node:test`) y YAML de GitHub. No hay `package.json`: las
herramientas de lint se ejecutan con `npx --yes` y versión fijada.

**Stack:** Node 22 (`node:test`, `node:child_process`), bash, `gh` CLI,
`orca-ide`, markdownlint-cli2, lychee y GitHub Actions.

**Spec:** `docs/historico/2026-11-09-base-proyecto-design.md`. Decisiones en
`docs/preguntas-abiertas.md` (D1 a D29).

## Restricciones globales

- Commits en español, en formato Conventional Commits:
  `<tipo>(<ámbito>): <resumen en imperativo y minúscula>`, sin punto final.
  Terminan con la línea
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Código, identificadores y nombres de fichero de scripts en inglés o
  español sin tildes, según el ejemplo de cada tarea. Docs en español con
  tildes.
- Sin emojis. Los mensajes de los hooks usan `[ERROR]` o `[INFO]`.
- `AGENTS.md` tiene 150 líneas o menos. Cada `docs/dominio/*.md` tiene 200
  líneas o menos. Cada `SKILL.md` tiene 120 líneas o menos.
- Versiones fijadas:
  - `npx --yes markdownlint-cli2@0.18.1`
  - acción `lycheeverse/lychee-action` y acciones `actions/*` fijadas por SHA
    (resuelve el SHA del tag con `gh api repos/<owner>/<repo>/git/ref/tags/<tag>`).
- Nunca leer ni imprimir `.env*`. No hay secretos en F0.
- Ningún push a `main` o `develop` después de la tarea 7, paso 3.

## Puntos de revisión

Fallos que el spec implica y que conviene vigilar:

1. **Comandos encadenados:** `echo x && git push origin main` también tiene que
   bloquearse. Va con un test en la tarea 2.
2. **`git push` sin argumentos** estando en `main` o `develop`: hay que
   bloquearlo. Va con un test en la tarea 2.
3. **`gh pr merge` sin número**, que usa el PR de la rama actual: se resuelve
   igual que con número. Va con un test en la tarea 2.
4. **Ficheros parecidos a `.env`** (`.env.example`, `docs/env.md`) no deben
   bloquearse. Va con un test en la tarea 2.
5. **Edición de un fichero nuevo** en un directorio que todavía no existe,
   estando en una rama protegida: también se bloquea. Va con un test en la
   tarea 2.

---

### Tarea 1: repo local y primer commit

**Ficheros:**

- Crear: `.gitignore`, `README.md`, `CHANGELOG.md`, `.markdownlint-cli2.jsonc`.
- Ya existen: `AGENTS.md` (provisional), `CLAUDE.md`, `docs/**`.

- [ ] **Paso 1:** `git init -b main` en `/home/usuario/00_datos/portal-pisos`.
- [ ] **Paso 2:** crear `.gitignore` con:
  `.env`, `.env.*`, `!.env.example`, `node_modules/`, `.worktrees/`,
  `*.log` y `.DS_Store`.
- [ ] **Paso 3:** crear `README.md` (unas 15 líneas) con qué es el proyecto,
  la fase actual (F0) y un enlace a `docs/README.md` y a `AGENTS.md`.
- [ ] **Paso 4:** crear `CHANGELOG.md` en formato Keep a Changelog, con
  `## [Unreleased]` y `### Añadido`.
- [ ] **Paso 5:** crear `.markdownlint-cli2.jsonc`:
  - Configuración: `MD013` desactivada (longitud de línea), `MD024` con
    `siblings_only: true` y `MD033` desactivada.
  - `globs`: `["**/*.md"]`.
  - `ignores`: `["node_modules", ".worktrees"]`.
- [ ] **Paso 6:** ejecutar `npx --yes markdownlint-cli2@0.18.1`.
  Esperado: `0 error(s)`. Corrige los docs existentes si falla.
- [ ] **Paso 7:** hacer el commit inicial en `main`:
  `git add -A && git commit -m "docs(base): añade definición inicial del proyecto"`.
- [ ] **Paso 8:** crear la rama de trabajo:
  `git switch -c chore/f0-base-proyecto`. Todo lo que sigue va en esta rama.

### Tarea 2: hooks de protección local

**Ficheros:**

- Crear:
  - `.claude/hooks/proteger-ramas.mjs`, portado de
    `/home/usuario/00_datos/poc-portal/.claude/hooks/proteger-ramas.mjs`. Se
    ajusta el mensaje a la regla 2 de AGENTS.md y a las skills `issue-start` y
    `issue-work`.
  - `.claude/hooks/bloquear-env.mjs`
  - `.claude/hooks/lib/guardas-git.mjs`, con la lógica pura.
  - `.claude/hooks/guardas-git.mjs`, que conecta stdin y `gh`.
  - `.githooks/pre-push` (bash, ejecutable).
  - `.claude/settings.json`
- Tests:
  - `tests/hooks/proteger-ramas.test.mjs`
  - `tests/hooks/bloquear-env.test.mjs`
  - `tests/hooks/guardas-git.test.mjs`
  - `tests/hooks/pre-push.test.mjs`

**Interfaces:**

- Contrato de un hook de Claude:
  - Entrada: JSON por stdin con `tool_name` y `tool_input`.
  - Salida: `exit 2` y un mensaje `[ERROR] ...` en stderr para bloquear;
    `exit 0` para permitir.
  - Si el JSON no es válido, se permite (`exit 0`).
- `lib/guardas-git.mjs` exporta
  `evaluarComando(comando: string, consultas: Consultas): { bloquear: boolean, motivo?: string }`.
  - `Consultas = { ramaActual(): string, baseDelPr(pr?: string): string, checksEnVerde(pr?: string): boolean }`.
  - `pr` es `undefined` cuando el comando no lleva número.
  - El entry implementa `Consultas` con:
    - `git branch --show-current`
    - `gh pr view [pr] --json baseRefName -q .baseRefName`
    - `gh pr checks [pr] --json bucket`: todos los `bucket` deben ser `pass`
      (también se aceptan `skipping`), y tiene que haber al menos un check.
- Ramas protegidas: `main` y `develop`.

- [ ] **Paso 1: tests de `guardas-git` (fallan).**
  Llaman a `evaluarComando` con `consultas` falsas y comprueban `bloquear`:

  | Comando | Consultas falsas | `bloquear` |
  |---|---|---|
  | `git push origin main` | | `true` |
  | `git push origin HEAD:develop` | | `true` |
  | `git push -u origin chore/3-x` | `ramaActual = chore/3-x` | `false` |
  | `git push` | `ramaActual = main` | `true` |
  | `git push` | `ramaActual = feat/4-y` | `false` |
  | `git push --force origin feat/4-y` | | `true` |
  | `git push -f origin feat/4-y` | | `true` |
  | `git push --force-with-lease` | | `true` |
  | `git push origin +feat/4-y` | | `true` |
  | `echo ok && git push origin main` | | `true` |
  | `gh pr merge 5 --squash` | base `main` | `true` |
  | `gh pr merge 5 --squash` | base `develop`, checks en rojo | `true` |
  | `gh pr merge 5 --squash` | base `develop`, checks en verde | `false` |
  | `gh pr merge --squash` | se espera `pr === undefined`; base `develop`, checks en verde | `false` |
  | `git status` | | `false` |
  | `ls` | | `false` |

- [ ] **Paso 2:** ejecutar `node --test tests/hooks/`.
  Esperado: FALLA, el módulo no existe.
- [ ] **Paso 3:** implementar `evaluarComando`.
  - Divide el comando en segmentos por `&&`, `||`, `;` y `|`.
  - Tokeniza cada segmento por espacios, respetando comillas simples y
    dobles.
  - Evalúa cada segmento con `git push` o `gh pr merge`.
  - Un refspec cuyo destino (la parte tras `:`, o el refspec entero si no hay
    `:`) sea `main` o `develop` bloquea.
- [ ] **Paso 4:** implementar el entry `guardas-git.mjs`:
  - Lee `tool_input.command`.
  - Llama a `evaluarComando` con `consultas` reales (`execFileSync`).
  - Si alguna consulta a `gh` falla, bloquea con el motivo
    `no se pudo verificar el PR`.
- [ ] **Paso 5: tests de `bloquear-env` (fallan).**
  Lanzan el script con `spawnSync('node', [script], { input })`.

  | Herramienta | Entrada | Exit |
  |---|---|---|
  | Read | `/x/.env` | 2 |
  | Read | `/x/.env.local` | 2 |
  | Read | `/x/.env.example` | 0 |
  | Read | `/x/docs/env.md` | 0 |
  | Bash | `cat .env` | 2 |
  | Bash | `grep KEY .env.production` | 2 |
  | Bash | `cp .env.example .env.tmp` | 2 (menciona `.env.tmp`) |
  | Bash | `cat .env.example` | 0 |
  | Bash | `echo hola` | 0 |

- [ ] **Paso 6:** implementar `bloquear-env.mjs`.
  - Read: comprueba el basename de `file_path`.
  - Bash: busca tokens que, tras quitar comillas y la ruta, cumplan
    `^\.env(\..+)?$` y no sean `.env.example`.
- [ ] **Paso 7: tests de `proteger-ramas` (fallan).**
  - Crean un repo temporal con `git init -b main` en `os.tmpdir()`.
  - Casos:
    - Write de `<tmp>/a.md` en `main`: exit 2.
    - Write de `<tmp>/nuevo/dir/b.md` en `main`: exit 2.
    - Tras `git switch -c feat/1-x`, el mismo Write: exit 0.
    - Write de `/tmp/<fuera de repo>/c.md`: exit 0.
- [ ] **Paso 8:** portar `proteger-ramas.mjs`, que ya cumple estos casos; solo
  cambia el mensaje. Ejecutar `node --test tests/hooks/proteger-ramas.test.mjs`.
  Esperado: PASA.
- [ ] **Paso 9: tests de `pre-push` (fallan).**
  Lanzan `bash .githooks/pre-push origin url` con stdin `<ref local> <sha> <ref remota> <sha>`:
  - Ref remota `refs/heads/develop`: exit 1.
  - Ref remota `refs/heads/main`: exit 1.
  - Ref remota `refs/heads/feat/2-z`: exit 0.
- [ ] **Paso 10:** implementar `.githooks/pre-push` (bash):
  - Lee las líneas de stdin.
  - Si la ref remota es `main` o `develop`, sale con 1 y el mensaje
    `[ERROR] push directo a <rama> bloqueado; usa un PR`.
  - Hacerlo ejecutable con `chmod +x`.
- [ ] **Paso 11:** crear `.claude/settings.json` con hooks `PreToolUse`:
  - `Edit|Write|NotebookEdit`: ejecuta `proteger-ramas.mjs`.
  - `Read|Bash`: ejecuta `bloquear-env.mjs`.
  - `Bash`: ejecuta `guardas-git.mjs`.
  - Comando de cada hook: `node "$CLAUDE_PROJECT_DIR/.claude/hooks/<x>.mjs"`.
- [ ] **Paso 12:** ejecutar `node --test tests/`.
  Esperado: todos PASAN, `fail 0`.
- [ ] **Paso 13:** commit:
  `feat(hooks): añade protección local de ramas, push, merge y .env`.

### Tarea 3: ADRs, producto y arquitectura

**Ficheros:**

- Crear:
  - `docs/decisiones/ADR-0001-stack-y-base.md`
  - `ADR-0002-usuarios-aislamiento-admin.md`
  - `ADR-0003-autenticacion.md`
  - `ADR-0004-email.md`
  - `ADR-0005-documentos-como-enlaces.md`
  - `ADR-0006-ramas-pr-merge.md` (incluye la protección local de la sección 4
    del spec y su límite)
  - `ADR-0007-versionado.md`
  - `ADR-0008-infra-y-red.md`
  - `ADR-0009-backups.md`
  - `ADR-0010-diseno-ui-tema.md`
  - `docs/producto/vision.md`: qué es, para quién, qué entra en v1 (entidades
    y vistas del borrador, admin, RGPD), qué queda fuera, y las decisiones
    D11, D12 y D13.
  - `docs/producto/glosario.md`: tabla término -> nombre en código:
    - Inmueble -> `Property`
    - Contrato de servicio -> `ServiceContract`
    - Contacto -> `Contact`
    - Inquilino -> `Tenant`
    - Contrato de alquiler -> `Lease`
    - Movimiento -> `Transaction`
    - Cobro de alquiler -> `RentCollection`
    - Línea de cobro -> `RentCollectionLine`
    - Categoría -> `Category`
    - Titular -> `holder`
    - Propietario (usuario) -> `owner`
  - `docs/arquitectura/capas.md`: las capas de microapp-template
    (`src/domain` puro, `src/features/<feature>`, `src/server`, `src/app`),
    qué va en cada una y la regla de `owner_id`. Indica que aplica desde F3.
  - `docs/arquitectura/infra.md`: D16, D17 y D18, con un diagrama de texto
    de la cadena de red.
- Modificar: `docs/preguntas-abiertas.md`. Se queda con:
  - el contexto;
  - una tabla de "decisiones -> dónde viven ahora";
  - lo que sigue pendiente: el responsable del tratamiento.

**Formato de un ADR:** `# ADR-NNNN: <título>`, `Estado: Aceptada (2026-11-09)`,
y las secciones `## Contexto`, `## Decisión`, `## Consecuencias`. Unas 40
líneas como máximo. El contenido se copia de las decisiones D* con sus valores
exactos; los grupos son los de la tabla 5.2 del spec.

- [ ] **Paso 1:** escribir los 10 ADRs.
- [ ] **Paso 2:** escribir `vision.md` y `glosario.md`.
- [ ] **Paso 3:** escribir `capas.md` e `infra.md`.
- [ ] **Paso 4:** recortar `preguntas-abiertas.md`.
- [ ] **Paso 5:** ejecutar `npx --yes markdownlint-cli2@0.18.1`.
  Esperado: `0 error(s)`.
- [ ] **Paso 6:** commit:
  `docs(decisiones): añade ADRs, visión, glosario y arquitectura`.

### Tarea 4: AGENTS.md, índice de docs y flujo

**Ficheros:**

- Modificar: `AGENTS.md`, que se reescribe entero según la sección 5.1 del
  spec, con las 12 reglas numeradas.
- Crear:
  - `docs/README.md`: índice con una tabla "tipo de tarea -> qué leer".
  - `docs/flujo/git.md`
  - `docs/flujo/issues.md`
  - `docs/flujo/orca.md`
  - `docs/diseno/README.md`: placeholder que dice "se rellena en F2" y lista
    las pantallas que se esperan.
- Test: `tests/estructura/docs.test.mjs`

- [ ] **Paso 1: test (falla).** `tests/estructura/docs.test.mjs` comprueba:
  - `AGENTS.md` tiene 150 líneas o menos.
  - Contiene los encabezados `## Reglas` y, como mínimo, los 12 números
    `1.` a `12.` dentro de esa sección.
  - Cada `docs/dominio/*.md` tiene 200 líneas o menos.
  - Existen todos los ficheros listados en esta tarea y en la tarea 3.
- [ ] **Paso 2:** ejecutar `node --test tests/estructura/`.
  Esperado: FALLA (faltan ficheros y secciones).
- [ ] **Paso 3:** escribir `AGENTS.md`.
  - Sección "Estado": `Fase F0 terminada; siguiente: F1 (reglas de dominio)`.
  - El mapa de docs enlaza a `docs/README.md`.
- [ ] **Paso 4:** escribir `docs/flujo/git.md`:
  - ramas `<tipo>/<n>-<descripcion>`;
  - squash hacia `develop` y merge commit hacia `main`;
  - versionado D26 con el ejemplo `0.3.0` -> `0.3.0-dev.17` -> `0.3.0` -> `0.4.0`;
  - protección local y su límite;
  - activación: `git config core.hooksPath .githooks`.
- [ ] **Paso 5:** escribir `docs/flujo/issues.md`:
  - las labels de la sección 4 del spec;
  - las columnas del campo `Estado` del Project;
  - criterio de "Listo para agente": tiene Contexto a leer, Reglas afectadas
    (o "ninguna, solo docs") y Criterios de aceptación que se puedan verificar.
- [ ] **Paso 6:** escribir `docs/flujo/orca.md` con los comandos literales:
  - Fuera de las terminales de Orca, la CLI es `${ORCA_CLI_COMMAND:-orca-ide}`.
    El `orca` a secas es el lector de pantalla de GNOME.
  - Crear el worktree:
    `orca-ide worktree create --name <tipo>-<n>-<desc> --no-parent --base-branch origin/develop --json`
    En F0, F1 y F2 va sin `--setup run`; se añade en F3, cuando exista
    `orca.yaml`.
  - Renombrar la rama:
    `git -C <ruta> branch -m "$(git -C <ruta> branch --show-current)" <tipo>/<n>-<desc>`.
  - Lanzar el agente:
    `orca-ide agent launch --agent claude --worktree path:<ruta> --prompt "/issue-work <n>" --json`.
  - Sin Orca:
    `git worktree add --no-track -b <tipo>/<n>-<desc> ../portal-pisos.worktrees/<n>-<desc> origin/develop`.
  - Antes de escribir los flags, comprobarlos con `orca-ide worktree create --help`
    y con `orca-ide agent launch --help`. Si difieren, se usa lo que diga
    `--help` y se anota.
- [ ] **Paso 7:** escribir `docs/README.md` y `docs/diseno/README.md`.
- [ ] **Paso 8:** ejecutar `node --test tests/` y
  `npx --yes markdownlint-cli2@0.18.1`. Esperado: los dos pasan.
- [ ] **Paso 9:** commit:
  `docs(flujo): reescribe AGENTS.md y documenta git, issues y Orca`.

### Tarea 5: skills, agente `reviewer` y script del Project

**Ficheros:**

- Crear:
  - `.claude/skills/{issue-create,issue-triage,issue-start,issue-work,smart-commit,smart-pr,daily-sync,release}/SKILL.md`
  - `.claude/agents/reviewer.md`
  - `scripts/project-estado.sh`
- Test: `tests/estructura/skills.test.mjs`

**Interfaces:**

- `scripts/project-estado.sh <numero-issue> "<Estado>"`:
  - Añade la issue al Project "portal-pisos" si no está, y fija el campo
    `Estado`.
  - `<Estado>` es uno de: `Backlog`, `Listo para agente`, `En curso`,
    `En revisión`, `Hecho`.
  - Busca el número del Project con `gh project list --owner hugovelez16 --format json`.
  - Busca los IDs con `gh project field-list` y `gh project item-list` (`--format json`).
  - Cambia el valor con `gh project item-edit --single-select-option-id`.
  - Sale con 1 si `<Estado>` no es válido.
- Con `disable-model-invocation: true`: `issue-triage`, `issue-start`,
  `issue-work`, `smart-commit`, `smart-pr`, `daily-sync`, `release`.
- Sin esa marca: `issue-create`. Los agentes la usan para apuntar ideas
  (regla 10). Si se invoca desde `issue-work`, crea la issue directamente en
  Backlog sin pedir confirmación.

- [ ] **Paso 1: test (falla).** `tests/estructura/skills.test.mjs` comprueba:
  - El conjunto de directorios de `.claude/skills/` es exactamente el de los 8
    nombres de arriba.
  - Cada `SKILL.md` tiene frontmatter con un `name` igual al nombre de su
    directorio y un `description` no vacío.
  - Cada `SKILL.md` tiene 120 líneas o menos.
  - Los 7 marcados llevan `disable-model-invocation: true` e `issue-create` no.
  - `.claude/agents/reviewer.md` tiene `tools` sin `Edit` ni `Write`.
- [ ] **Paso 2:** ejecutar `node --test tests/estructura/skills.test.mjs`.
  Esperado: FALLA.
- [ ] **Paso 3:** portar `issue-create` e `issue-triage` desde
  `/home/usuario/00_datos/poc-portal/.claude/skills/`:
  - Cambiar Forgejo y `scripts/forgejo-api.sh` por `gh issue` y
    `scripts/project-estado.sh`.
  - Usar las labels y las plantillas de la sección 4 del spec.
- [ ] **Paso 4:** escribir `issue-start`, con los pasos 3.1 a 3.4 de la sección
  6 del spec y los comandos de `docs/flujo/orca.md`.
  - Antes de crear nada, comprueba que la issue está en `Listo para agente`.
  - Al terminar, ejecuta `scripts/project-estado.sh <n> "En curso"`.
- [ ] **Paso 5:** escribir `issue-work`, partiendo de
  `/home/usuario/00_datos/poc-portal/.claude/skills/{issue-work,dev-loop}`:
  - Sigue los pasos 4 y 5 de la sección 6 del spec.
  - Verificación:
    - En F0, F1 y F2: `node --test tests/` y `npx --yes markdownlint-cli2@0.18.1`.
    - Desde F3, lo que diga `AGENTS.md`.
  - Lanza el subagente `reviewer`.
  - Hace los commits y el PR él mismo, siguiendo `docs/flujo/git.md`. No puede
    invocar `smart-commit` ni `smart-pr`, porque tienen la invocación por el
    modelo desactivada.
  - Para hacer merge, espera los checks con `gh pr checks <n> --watch`. Solo
    hace `gh pr merge <n> --squash --delete-branch` si `reviewer` dio `APTO`.
  - Máximo 3 vueltas de corrección. Si se agotan, comenta en el PR y para.
- [ ] **Paso 6:** portar `smart-commit`, `smart-pr` (fusionado con `smart-push`)
  y `daily-sync` desde `/home/usuario/00_datos/saas-ski-portal/.claude/skills/`:
  - Base `develop`.
  - Plantilla de PR de `.github/pull_request_template.md`.
  - Quitar lo que es específico de saas-ski-portal (backend Python,
    `frontend/package.json`).
- [ ] **Paso 7:** escribir `release`:
  - Abre el PR `develop` -> `main` con título `chore(release): vX.Y.Z`.
  - Pasa `[Unreleased]` a `[X.Y.Z] - <fecha>` en el CHANGELOG.
  - Nunca hace el merge.
  - Después del merge del usuario: rama `chore/<n>-subir-version`, que sube la
    versión de `develop`. En F0, F1 y F2 no hay `package.json`, así que solo se
    toca el CHANGELOG.
- [ ] **Paso 8:** escribir `.claude/agents/reviewer.md` según la sección 7.2
  del spec.
  - Frontmatter con `tools: Read, Grep, Glob, Bash` y una nota en el cuerpo:
    Bash solo para `git diff`, `git log` y `gh issue view`.
  - Salida: `VEREDICTO: APTO|NO APTO` y una lista de hallazgos con la etiqueta
    `[BLOQUEANTE]` o `[MENOR]`.
- [ ] **Paso 9:** escribir `scripts/project-estado.sh` y hacerlo ejecutable con
  `chmod +x`. Se verifica en la tarea 7.
- [ ] **Paso 10:** ejecutar `node --test tests/` y
  `npx --yes markdownlint-cli2@0.18.1`. Esperado: los dos pasan.
- [ ] **Paso 11:** commit:
  `feat(skills): añade skills del ciclo issue-orca-pr y agente reviewer`.

### Tarea 6: plantillas de GitHub y CI

**Ficheros:**

- Crear:
  - `.github/ISSUE_TEMPLATE/tarea-agente.yml`
  - `.github/ISSUE_TEMPLATE/bug.yml`
  - `.github/ISSUE_TEMPLATE/idea.yml`
  - `.github/ISSUE_TEMPLATE/config.yml`
  - `.github/pull_request_template.md`
  - `.github/workflows/ci.yml`
  - `lychee.toml`
- Contenido: el de la sección 4 del spec.

- [ ] **Paso 1:** escribir los formularios de issue. `tarea-agente.yml` tiene
  6 campos `textarea`, todos con `validations.required: true`:
  - `objetivo`
  - `contexto` ("Contexto a leer: rutas y secciones")
  - `reglas` ("Reglas afectadas: IDs o 'ninguna'")
  - `criterios`
  - `fuera-alcance`
  - `ficheros`

  Además, `labels: ["tipo/feat"]`. `config.yml` lleva
  `blank_issues_enabled: false`.
- [ ] **Paso 2:** escribir la plantilla de PR con estas secciones:
  `Closes #`, `Qué cambia`, `Reglas afectadas`, `Verificación (comandos y
  resultado)` y la casilla `[ ] Entrada en CHANGELOG [Unreleased]`.
- [ ] **Paso 3:** escribir `ci.yml`:
  - Se dispara con `on.pull_request.branches: [main, develop]`.
  - `concurrency` con `cancel-in-progress`.
  - `permissions: contents: read`.
  - Job `base` en `ubuntu-latest`:
    1. checkout;
    2. `actions/setup-node` con `node-version: 22`;
    3. `node --test tests/`;
    4. `npx --yes markdownlint-cli2@0.18.1`;
    5. lychee con `args: --offline --no-progress '**/*.md'` y
       `fail: true`.
  - Las acciones van fijadas por SHA, con el tag en un comentario.
- [ ] **Paso 4:** escribir `lychee.toml` con `exclude_path = ["node_modules",
  ".worktrees"]`.
- [ ] **Paso 5:** revisar a mano `ci.yml` contra el paso 3. La validación real
  la hace GitHub en el primer PR (tarea 9, paso 4). Si el workflow no parsea,
  el check `base` no aparece y el paso 4 de la tarea 9 falla.
- [ ] **Paso 6:** commit:
  `ci(base): añade plantillas de issue y PR y workflow de CI`.

### Tarea 7: crear el repo remoto y configurar GitHub

**Requiere la confirmación explícita del usuario** antes del paso 2: crea un
recurso externo. Antes del paso 6, el usuario debe ejecutar
`! gh auth refresh -s project`.

- [ ] **Paso 1:** comprobar que estás en `chore/f0-base-proyecto` y que el
  árbol está limpio (`git status --short` vacío).
- [ ] **Paso 2:** crear el repo:
  `gh repo create hugovelez16/portal-pisos --private --description "Portal de gestión de inmuebles: pisos, contratos, inquilinos, gastos e ingresos"`.
  Después, `git remote add origin https://github.com/hugovelez16/portal-pisos.git`.
- [ ] **Paso 3:** subir las ramas base. Es la única vez que se hace push
  directo, antes de activar `.githooks`:
  1. `git push -u origin main`
  2. `git push origin main:refs/heads/develop`
  3. `gh repo edit hugovelez16/portal-pisos --default-branch develop --enable-squash-merge --enable-merge-commit --enable-rebase-merge=false --delete-branch-on-merge`
- [ ] **Paso 4:** activar el hook git:
  `git config core.hooksPath .githooks`.
  Verificar con `git config --get core.hooksPath`. Esperado: `.githooks`. La
  lógica del hook ya está cubierta por `tests/hooks/pre-push.test.mjs`. No
  intentes un push real a `develop` para probarlo: el hook `guardas-git` de
  Claude lo bloquearía antes y no se probaría nada.
- [ ] **Paso 5:** labels:
  1. Borrar las que trae GitHub por defecto:
     `gh label list --json name -q '.[].name' | xargs -I{} gh label delete {} --yes`.
  2. Crear las de la sección 4 del spec con `gh label create <nombre> --color <hex>`.
     Un color por familia: `tipo/*` `1d76db`, `area/*` `0e8a16`,
     `prioridad/alta` `b60205`, `prioridad/media` `fbca04`,
     `prioridad/baja` `c5def5`, `bloqueada` `000000`.
- [ ] **Paso 6:** milestone y Project:
  1. Milestone:
     `gh api repos/hugovelez16/portal-pisos/milestones -f title=v1`.
  2. Project:
     `gh project create --owner hugovelez16 --title portal-pisos`.
  3. Enlazarlo al repo:
     `gh project link <num> --owner hugovelez16 --repo portal-pisos`.
  4. Campo de estado:
     `gh project field-create <num> --owner hugovelez16 --name Estado --data-type SINGLE_SELECT --single-select-options "Backlog,Listo para agente,En curso,En revisión,Hecho"`.
  5. Paso manual del usuario: en la web, crear una vista Board agrupada por
     `Estado`. La API no crea vistas.
- [ ] **Paso 7:** crear la issue #1 con la plantilla de tarea de agente:
  - Título `F0: base del proyecto`.
  - Labels `tipo/chore` y `area/flujo`, milestone `v1`.
  - Contexto a leer: el spec y este plan.

  Después, `scripts/project-estado.sh 1 "En curso"`. Esperado: exit 0 y la
  issue aparece en el Project con `Estado = En curso`.
- [ ] **Paso 8:** verificar el resultado:
  - `gh repo view hugovelez16/portal-pisos --json visibility,defaultBranchRef`:
    esperado `PRIVATE` y `develop`.
  - `gh label list`: 18 labels.

### Tarea 8: backlog inicial

- [ ] **Paso 1:** crear con `gh issue create` las issues de la sección 8 del
  spec.
  - Las de F1, F2, F3 y F5 llevan la plantilla de tarea de agente rellenada,
    milestone `v1`, las labels `tipo/*` y `area/*` que les correspondan y
    `prioridad/media`, salvo F1, que va con `prioridad/alta`.
  - Contexto a leer de las de F1: `docs/dominio/borrador-modelo.md` (la
    sección de su entidad) y `docs/producto/glosario.md`.
  - Las futuras van sin milestone, con `tipo/feat` y `prioridad/baja`, y solo
    con Objetivo y Contexto (plantilla de idea).
- [ ] **Paso 2:** fijar el estado de cada una:
  - las 6 de F1: `scripts/project-estado.sh <n> "Listo para agente"`;
  - el resto: `"Backlog"`.
- [ ] **Paso 3:** comprobar que no falta ninguna.
  `gh issue list --limit 100 --json number,title,milestone`: esperado, el
  número de issues de la sección 8 del spec más la #1.

### Tarea 9: PR de F0, merge a develop y prueba en frío

- [ ] **Paso 1:** añadir en `CHANGELOG.md`, bajo `[Unreleased]`, la línea
  `- Base del proyecto: docs, ADRs, hooks de protección local, skills y CI (#1)`.
  Commit: `docs(changelog): registra la base del proyecto`.
- [ ] **Paso 2:** `git push -u origin chore/f0-base-proyecto`. El hook
  `guardas-git` lo permite.
- [ ] **Paso 3:** abrir el PR:
  `gh pr create --base develop --title "chore(base): base del proyecto F0" --body-file <cuerpo según plantilla con "Closes #1">`.
  Después, `scripts/project-estado.sh 1 "En revisión"`.
- [ ] **Paso 4:** `gh pr checks --watch`. Esperado: `base` en `pass`. Si falla,
  diagnostica con `gh run view --log-failed`, corrige, haz push y repite.
- [ ] **Paso 5:** lanzar el subagente `reviewer` sobre el PR. Esperado:
  `VEREDICTO: APTO`. Con hallazgos bloqueantes, corrige y vuelve al paso 4.
- [ ] **Paso 6:** `gh pr merge --squash --delete-branch`. Esperado: el merge se
  completa y la issue #1 se cierra. Comprobar con
  `gh issue view 1 --json state`, que debe dar `CLOSED`.
- [ ] **Paso 7:** prueba en frío.
  1. `git switch develop && git pull --ff-only`.
  2. Ejecutar:
     `claude -p "Sin leer más que AGENTS.md y lo que enlace: ¿en qué fase está el proyecto y cuáles son los pasos exactos para empezar la issue de F1 de Inmueble?"`
  3. Esperado: responde F1, `/issue-start <n>` y nombra los ficheros de
     contexto correctos. Si no, ajusta `AGENTS.md` en un PR de seguimiento.
- [ ] **Paso 8:** informar al usuario de dos cosas:
  - Puede abrir y fusionar el PR de release `develop` -> `main` con `/release`
    cuando quiera.
  - Queda pendiente la vista Board del paso 6.5 de la tarea 7.
