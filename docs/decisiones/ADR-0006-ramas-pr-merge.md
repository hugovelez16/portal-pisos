# ADR-0006: Ramas, PR y merge

Estado: Aceptada (2026-11-09)

## Contexto

Quien implementa son agentes de IA lanzados con Orca, uno por issue y
worktree. El repo es privado y está en el plan Free de GitHub, que no permite
proteger ramas en repos privados. Se comprobó el 2026-11-09 con la respuesta
"Upgrade to GitHub Pro or make this repository public".

## Decisión

- Ramas:
  - `main`: producción.
  - `develop`: integración y dev.
  - Ramas de trabajo: `<tipo>/<n>-<descripcion-en-español>`.
- Commits en español con Conventional Commits. Código e identificadores en
  inglés.
- Los PR siempre van a `develop`.
- Merge:
  - Hacia `develop`, squash merge.
  - De `develop` a `main`, merge commit.
- Quién hace el merge:
  - El agente puede hacer merge a `develop`, solo si los checks están en verde
    y el `reviewer` da `APTO`.
  - A `main` solo hace merge el usuario.
- **La protección es local:**
  - Hooks de Claude:
    - `proteger-ramas`: impide editar en `main` o `develop`.
    - `guardas-git`: impide hacer push a `main` o `develop`, hacer
      force-push y hacer merge con base `main` o con checks que no estén en
      verde.
    - `bloquear-env`: impide leer ficheros `.env`.
  - Hook git `.githooks/pre-push`.

## Consecuencias

- GitHub no impide nada en el servidor. Un push desde otra máquina o un merge
  desde la web se saltan las protecciones.
- Pasar a GitHub Pro permitiría añadir la protección real (issue futura).
- No se exigen aprobaciones en los PR: el agente usa el token del usuario y
  GitHub no deja aprobar un PR propio.
