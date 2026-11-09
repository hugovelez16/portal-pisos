# AGENTS.md

Fuente única de reglas para agentes (Claude Code, Codex y los agentes lanzados con Orca).

## Estado del proyecto

Fase de definición, iniciada el 2026-11-09. Todavía no hay código.

1. Antes de preguntar nada al usuario, lee `docs/preguntas-abiertas.md`. Ahí
   están las decisiones cerradas (D*) y las preguntas pendientes (P*).
2. No vuelvas a preguntar decisiones cerradas.
3. No generes código, no hagas scaffolding y no instales dependencias hasta que
   el spec esté aprobado.

## Reglas provisionales

- Commits y ramas en español, con Conventional Commits. Código e
  identificadores en inglés.
- Docs y UI en español.
