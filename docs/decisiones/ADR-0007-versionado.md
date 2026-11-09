# ADR-0007: Versionado

Estado: Aceptada (2026-11-09)

## Contexto

Varios agentes trabajan en paralelo. Si cada PR subiera la versión, habría
conflictos constantes. Además, Komodo tiene que poder volver a una versión
concreta también en dev.

## Decisión

Se usa SemVer con prereleases en dev:

1. En `develop`, `package.json` guarda la **próxima** versión (por ejemplo
   `0.3.0`).
2. Cada push a `develop` hace que `deploy-dev` calcule
   `0.3.0-dev.<github.run_number>`, etiquete con ella la imagen en GHCR, cree
   el tag git `v0.3.0-dev.N` y despliegue el stack dev.
3. Release:
   - Un PR `chore(release): prepara v0.3.0` a `develop` (skill `release`, con
     su propia issue) pasa `[Unreleased]` a `[0.3.0]` en el CHANGELOG.
   - Después se abre el PR de `develop` a `main`.
   - El merge lo hace el usuario.
   - `deploy-prod` publica `v0.3.0` y `latest`.
4. Después de la release, un PR a `develop` sube la versión a la siguiente.

Los PR normales no tocan la versión. Solo añaden su línea en `[Unreleased]`.

## Consecuencias

- `0.3.0-dev.5` es anterior a `0.3.0` según SemVer, así que el orden es
  correcto.
- Los números `N` pueden saltarse valores (ejecuciones fallidas). No importa.
- Hasta F3 no hay `package.json`: la release solo toca el CHANGELOG.
