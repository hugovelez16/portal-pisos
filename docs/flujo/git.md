# Flujo git

Las decisiones están en ADR-0006 (ramas, PR y merge) y en ADR-0007
(versionado).

## Ramas

| Rama | Para qué | Quién escribe |
|---|---|---|
| `main` | Producción. Cada merge es una release | Solo el usuario, mediante un PR desde `develop` |
| `develop` | Integración. Cada merge despliega en dev desde F3 | Solo por PR: squash merge, que puede hacer el agente (regla 5) |
| `<tipo>/<n>-<descripcion>` | Una issue, un worktree | El agente o la persona que trabaja la issue |

`<tipo>` es uno de `feat`, `fix`, `docs`, `chore`, `refactor`, `test` o `ci`.
`<n>` es el número de la issue. La descripción va en español, en minúsculas y
con guiones, por ejemplo `feat/23-alta-de-inmueble`.

## Commits

Se usa Conventional Commits en español, con este formato:

```text
<tipo>(<ámbito>): <resumen en imperativo y minúscula>
```

Sin punto final. Ejemplo:

```text
feat(inmuebles): añade alta de inmueble con datos registrales
```

Los commits son atómicos: un cambio lógico por commit. Sin líneas `Co-Authored-By` ni pies de atribución ("Generated with Claude Code" o similares) en commits
ni PR.

## PR y merge

- Base: siempre `develop`. Se usa la plantilla
  `.github/pull_request_template.md`.
- El PR añade su línea en `## [Unreleased]` del `CHANGELOG.md` y no toca la
  versión.
- Merge a `develop`: squash, con `--delete-branch`.
- Antes del merge, si el PR está en conflicto o desfasado (`DIRTY` o
  `BEHIND`), se sincroniza con `git merge origin/develop` y push normal, nunca
  con rebase ni force-push. Las reglas de resolución por fichero están en el
  paso "Sincronización" de `.claude/skills/issue-work/SKILL.md`.
- Release de `develop` a `main`: merge commit, que hace el usuario.

## Versionado (ADR-0007)

Ejemplo:

1. Tras la release `0.2.0`, `develop` pasa a `0.3.0`. Es la próxima versión,
   que vive en `package.json` desde F3.
2. Cada merge a `develop` despliega `0.3.0-dev.N`, donde N es el
   `github.run_number`. Por ejemplo, `0.3.0-dev.17`.
3. `/release`:
   1. Crea una issue de release.
   2. Abre a `develop` el PR `chore(release): prepara v0.3.0`, que pasa
      `[Unreleased]` a `## [0.3.0] - <fecha>`.
   3. Abre el PR de `develop` a `main`. El usuario hace el merge y se publican
      `v0.3.0` y `latest`.
4. Un PR `chore/<n>-subir-version` lleva `develop` a `0.4.0`.

## Protección local

El plan Free de GitHub no protege ramas en repos privados. Lo que protege es:

- Hooks de Claude (`.claude/settings.json`):
  - `proteger-ramas`: bloquea Edit y Write en `main` y `develop`.
  - `guardas-git`: bloquea `git push` a `main` o `develop`, el force-push, y
    `gh pr merge` con base `main` o con checks que no estén en verde.
  - `bloquear-env`: bloquea la lectura de `.env*`.
- Hook git `.githooks/pre-push`: bloquea el push de `main` y `develop`.
  Se activa una vez por clon:

  ```bash
  git config core.hooksPath .githooks
  ```

Límites:

- GitHub no impide nada en el servidor. Un push desde otra máquina o un merge
  desde la web se saltan estas protecciones.
- `proteger-ramas` solo vigila Edit y Write. Una edición por Bash (`sed -i`,
  `>`) o un `git commit` en `develop` no lo para nada. Lo que sí queda
  bloqueado es el push posterior.
- `bloquear-env` es conservador: también bloquea comandos que no leen el
  contenido, como `ls .env`, `test -f .env` o `cp .env.example .env`. Esos los
  ejecuta el usuario con `!`. Tampoco detecta ofuscaciones de shell.
- `guardas-git` evalúa `git push` en la rama del directorio del comando (`cd` y
  `git -C` incluidos). Si no puede consultar un PR, bloquea el merge.
  Parte desde el `cwd` de la sesión, atraviesa `bash -c`, `eval`, `sudo`,
  `timeout` y `xargs`, e ignora el cuerpo de los heredocs.
- `bloquear-env` no bloquea un Grep sobre un directorio sin glob ni con un glob
  de llaves (`{a,b}`). Es un límite asumido: no se corrige.
