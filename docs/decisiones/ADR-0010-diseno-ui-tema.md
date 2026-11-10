# ADR-0010: Diseño, UI y tema

Estado: Aceptada (2026-11-09)

## Contexto

El front se diseña antes que el código (F2) con el MCP de Figma. El uso es
mixto: en el móvil se hacen apuntes rápidos y consultas, y en el escritorio se
miran informes y fichas largas.

## Decisión

- Se crea desde cero un fichero de Figma con tokens, componentes alineados con
  shadcn/ui y las pantallas clave. El usuario lo revisa.
- La UI es responsive y se diseña igual para móvil y para escritorio: cada
  pantalla clave tiene sus dos vistas en Figma.
- Tema claro y oscuro desde v1, a partir de los mismos tokens.

## Consecuencias

- Los tokens de Figma se trasladan a variables CSS de Tailwind 4 y shadcn en
  F3.
- El enlace al fichero y la lista de pantallas viven en `docs/diseno/README.md`.
- El plan Starter de Figma solo admite un modo por colección: el tema claro y
  el oscuro son dos colecciones, `Light` y `Dark`, con las mismas variables
  (detalle en `docs/diseno/README.md`).
