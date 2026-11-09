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

1. Crea la rama `chore/release-vX.Y.Z` desde `origin/develop`, en un worktree.
2. En `CHANGELOG.md`:
   - renombra `## [Unreleased]` a `## [X.Y.Z] - <AAAA-MM-DD>`;
   - añade encima un `## [Unreleased]` vacío.
3. Commit: `chore(release): prepara vX.Y.Z`, sin `Co-Authored-By` ni pies de
   atribución (AGENTS.md regla 3).
4. Push de la rama y PR a `develop`. Es un PR normal: con los checks en verde
   se puede fusionar con squash.
5. Abre el PR `develop` -> `main`:

   ```bash
   gh pr create --repo hugovelez16/portal-pisos --base main --head develop \
     --title "chore(release): vX.Y.Z" --body-file <fichero>
   ```

   El cuerpo lleva la sección `[X.Y.Z]` del CHANGELOG y la verificación.
6. Avisa al usuario: "PR de release listo: <url>. El merge (merge commit) lo
   haces tú cuando los checks estén en verde."

## 4. Después del merge (cuando el usuario lo confirme)

1. Comprueba el merge:
   `gh pr view <pr> --json state,mergedAt`.
2. Desde F3, `deploy-prod` publica `vX.Y.Z` y `latest`. Comprueba que el run
   terminó bien.
3. Rama `chore/<n>-subir-version` desde `origin/develop`:
   - Desde F3, sube `package.json` (y el lockfile) a la siguiente versión. Por
     defecto es el siguiente minor; pregunta si es un patch.
   - Antes de F3 no hay nada que subir: omite este paso.
4. Haz el PR a `develop` siguiendo `/smart-pr`.

## 5. Informe

Devuelve la versión publicada, la URL del PR de release y el PR de la
siguiente versión, si lo hubo.
