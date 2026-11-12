# ADR-0010: Diseño, UI y tema

Estado: Aceptada (2026-11-09)

## Contexto

El front se diseña antes que el código (F2). El uso es
mixto: en el móvil se hacen apuntes rápidos y consultas, y en el escritorio se
miran informes y fichas largas.

## Decisión

- Desde 2026-11-10 el diseño se hace con prototipos HTML estáticos en
  `docs/diseno/prototipos/`: Tailwind 4 por CDN con versión fijada, el estilo de
  shadcn/ui y los tokens como variables CSS. Sustituyen a Figma porque el MCP
  de Figma, en plan Starter, agotó su cupo de llamadas durante la #61. El
  fichero de Figma (tokens, componentes y pantallas de acceso de #8 y #60)
  queda como referencia histórica y no se amplía.
- La UI es responsive y se diseña igual para móvil y para escritorio: cada
  pantalla clave tiene sus dos vistas en el prototipo.
- Tema claro y oscuro desde v1, a partir de los mismos tokens.

## Consecuencias

- Los tokens de `docs/diseno/prototipos/base.css` se trasladan a variables CSS
  de Tailwind 4 y shadcn en F3.
- Las instrucciones y la lista de pantallas viven en `docs/diseno/README.md`.
- El tema claro y el oscuro usan los mismos nombres de variable: `:root` y la
  clase `dark`.
- Los prototipos no añaden `package.json` ni dependencias (AGENTS.md).
