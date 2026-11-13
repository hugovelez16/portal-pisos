---
name: release
description: Prepara una release de portal-pisos - abre el PR develop -> main con la versión fijada y el CHANGELOG, y tras el merge del usuario abre el PR que sube develop a la siguiente versión. Nunca hace el merge a main. Usar con "/release".
disable-model-invocation: true
---

# release

La decisión está en ADR-0007 y el detalle en `docs/flujo/git.md`. El merge a
`main` lo hace SIEMPRE el usuario (AGENTS.md regla 5). El hook `guardas-git`
lo bloquea de todas formas.

## 1. Comprobaciones

```bash
git fetch origin
git log --oneline origin/main..origin/develop
gh pr list --repo hugovelez16/portal-pisos --base develop --state open
```

- Si `develop` no tiene commits nuevos respecto a `main`, para.
- Si hay PR abiertos a `develop`, enuméralos y pregunta si se espera a ellos.

## 2. Versión

- **Desde F3:** la versión es la de `package.json` en `origin/develop`.
- **Antes de F3** (sin `package.json`):
  - si no hay ninguna release, propón `0.1.0`;
  - si la hay, propón el siguiente minor;
  - confírmalo con el usuario.

## 3. PR de release

1. Crea la issue con `/issue-create`:
   - título `chore(release): vX.Y.Z`;
   - labels `tipo/chore`, `area/flujo` y `prioridad/alta`;
   - milestone `v1` si aplica.

   Te da `<n>`.
2. Crea la rama `chore/<n>-release-vX-Y-Z` desde `origin/develop`, en un
   worktree.
3. En `CHANGELOG.md`:
   - renombra `## [Unreleased]` a `## [X.Y.Z] - <AAAA-MM-DD>`;
   - añade encima un `## [Unreleased]` vacío.

   Es la excepción a la regla 4: este PR no añade una línea nueva.
   - Redacta también la entrada de la versión en `src/content/novedades.ts`
     (versión, fecha ISO y grupos Nuevo, Mejorado y Corregido, de 3 a 11
     puntos en total), a partir de `[X.Y.Z]`, en lenguaje llano y sin detalles
     internos (límites, CSP, contenedores, CI, IDs de reglas, rutas de código;
     la seguridad sale como "Mejoras de seguridad"). La nueva entrada va la
     primera de la lista. Se escribe en cada release, no en cada PR.
4. Commit: `chore(release): prepara vX.Y.Z`, sin `Co-Authored-By` ni pies de
   atribución (AGENTS.md regla 3).
5. Push de la rama y PR a `develop` con `Closes #<n>`. Merge con squash solo si
   se cumplen las dos condiciones: checks en verde y `reviewer` con `APTO`
   (AGENTS.md regla 5). Después, `scripts/project-estado.sh <n> "Hecho"`.
6. Abre el PR `develop` -> `main`:

   ```bash
   gh pr create --repo hugovelez16/portal-pisos --base main --head develop \
     --title "chore(release): vX.Y.Z" --body-file <fichero>
   ```

   El cuerpo lleva la sección `[X.Y.Z]` del CHANGELOG y la verificación.
7. Avisa al usuario: "PR de release listo: <url>. El merge (merge commit) lo
   haces tú cuando los checks estén en verde."

## 4. Después del merge (cuando el usuario lo confirme)

1. Comprueba el merge:
   `gh pr view <pr> --json state,mergedAt`.
2. Desde F3, `deploy-prod` publica `vX.Y.Z` y `latest`. Comprueba que el run
   terminó bien.
3. **Antes de F3 no hay nada que subir: omite este paso.**

   Desde F3:
   1. Crea la issue `chore(release): sube develop a vX.Y.Z` con
      `/issue-create`. Te da `<m>`.
   2. Crea la rama `chore/<m>-subir-version` desde `origin/develop`.
   3. Sube `package.json` y el lockfile a la siguiente versión. Por defecto es
      el siguiente minor; pregunta si es un patch.
   4. Haz el PR a `develop` con `Closes #<m>`, siguiendo `/smart-pr`. Es otra
      excepción a la regla 4: no añade línea de CHANGELOG.

## 5. Informe

Devuelve la versión publicada, la URL del PR de release y el PR de la
siguiente versión, si lo hubo.
