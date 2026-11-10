---
name: issue-work
description: Lleva una issue de principio a fin dentro de su worktree - lee la issue y el contexto que cita, implementa con TDD, verifica, pasa el subagente reviewer, hace commit, push y PR a develop con Closes #n, y hace squash merge a develop solo si los checks están en verde y el reviewer da APTO. Usar con "/issue-work <n>" (lo lanza issue-start).
disable-model-invocation: true
---

# issue-work

La issue es la especificación. No necesitas la conversación que la originó.

## Autorización

Ejecutar esta skill sobre una issue en "Listo para agente" autoriza, solo para
esa issue y su rama: hacer commits, `git push -u origin <rama>`, abrir un PR a
`develop`, sincronizarla con `git merge origin/develop` y hacer squash merge a
`develop` si se cumplen las condiciones del paso 6.

No autoriza: push a `main` o `develop`, force-push, merge a `main`, tocar otras
ramas o issues, ni salirse del alcance de la issue. Los hooks bloquean lo
peor, pero la responsabilidad es tuya.

## Flujo

### 1. Contexto (solo lectura)

1. `gh issue view <n> --repo hugovelez16/portal-pisos --comments`.
2. Lee `AGENTS.md` y SOLO las rutas de "Contexto a leer" y "Ficheros
   probables" (AGENTS.md regla 1).
3. Comprueba que `git branch --show-current` es `<tipo>/<n>-...`. Si no lo es,
   para.
4. Si falta contexto o hay una regla ambigua: comenta la duda en la issue,
   mueve la issue a "Backlog" con `scripts/project-estado.sh` y para.

### 2. Plan

Escribe un plan corto: qué ficheros, qué tests y en qué orden. Tiene que
cubrir cada criterio de aceptación. No lo pidas aprobar: la issue ya es el
encargo.

### 3. Implementación

- Hay código: TDD. Escribe el test, míralo fallar, implementa y míralo pasar.
  El test cita el ID de la regla (`// R-XXX-NN`).
- Solo docs: escribe el contenido y verifícalo con el lint.
- Lo que encuentres fuera del alcance de la issue no lo arregles. Regístralo
  con `/issue-create` y cítalo en el PR.

### 4. Verificación

- Fases F0, F1 y F2:

  ```bash
  node --test 'tests/**/*.test.mjs'
  npx --yes markdownlint-cli2@0.18.1
  ```

- Desde F3, además, los comandos de la sección "Comandos" de `AGENTS.md`.
- Comprueba cada criterio de aceptación con su comando y guarda la salida
  resumida.
- Tienes como máximo 3 vueltas para corregir. Si después de 3 sigue fallando
  algo, no hagas push: comenta en la issue qué falla, ejecuta
  `scripts/project-estado.sh <n> "Backlog"`, añade la label `bloqueada` y para.

### 5. Revisión

Lanza el subagente `reviewer` y pásale el número de la issue, la salida de
`git diff origin/develop...HEAD` y el texto de las reglas citadas. Con
`NO APTO`, corrige y vuelve al paso 4. Cada corrección cuenta como una vuelta.

### 6. Entrega

1. **CHANGELOG.** Añade tu línea en `## [Unreleased]` de `CHANGELOG.md`, bajo
   el subtítulo que toque, con `(#<n>)` al final.
2. **Commits.** Sigue `docs/flujo/git.md`: commits atómicos, en español, sin
   emojis. Antes revisa `git status -s` y no metas ficheros ajenos a la issue.
   Sin líneas `Co-Authored-By` ni pies de atribución ("Generated with Claude Code" o similares) en commits ni en el PR (AGENTS.md regla 3).
3. **Push.** `git push -u origin <rama>`.
4. **PR.** Escribe el cuerpo en el scratchpad con las secciones de
   `.github/pull_request_template.md`. Incluye `Closes #<n>` y la verificación
   real (comandos y resultado). Después ejecuta:

   ```bash
   gh pr create --repo hugovelez16/portal-pisos --base develop \
     --title "<tipo>(<ámbito>): <descripción>" --body-file <fichero>
   scripts/project-estado.sh <n> "En revisión"
   ```

5. **Checks.** `gh pr checks <pr> --watch`. Si alguno falla:
   1. Diagnostica con `gh run view <id> --log-failed`.
   2. Corrige y vuelve al paso 4. Cuenta como vuelta.
6. **Sincronización.** Antes del merge, mira
   `gh pr view <pr> --json mergeable,mergeStateStatus`. Si es `DIRTY` o
   `BEHIND`, ejecuta `git fetch origin && git merge origin/develop`. Nunca
   rebase ni force-push. Resuelve los conflictos así:
   - `CHANGELOG.md` y `docs/preguntas-abiertas.md`: conserva las dos partes.
     Si un ID de pregunta se repite, renumera el tuyo.
   - `docs/producto/glosario.md`: conserva las dos partes. Si un término sale
     con dos nombres de código, para y comenta en el PR.
   - Conflicto en otro fichero: para y comenta en el PR.

   Repite la verificación del paso 4, haz commit del merge y push normal.
   Después mira `gh api repos/{owner}/{repo}/pulls/<pr> --jq .mergeable_state`: con
   `dirty`, repite la sincronización; con `clean` o `unstable` y sin run para
   el SHA de cabeza a los 2 minutos, cierra y reabre el PR una vez. Si sigue
   sin run, comenta en el PR y para. Espera a que los checks pasen otra vez.
7. **Merge.** Solo si los checks están en verde y el `reviewer` dio `APTO`:

   ```bash
   gh pr merge <pr> --squash --delete-branch
   scripts/project-estado.sh <n> "Hecho"
   ```

   Si no se cumplen las dos condiciones, comenta en el PR qué falta y para.
   No hagas merge.

### 7. Informe

Devuelve la URL de la issue y la del PR, si se hizo merge o no y por qué, la
verificación (comando y resultado), las issues creadas durante el trabajo y el
veredicto del `reviewer`.
