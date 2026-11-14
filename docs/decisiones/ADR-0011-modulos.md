# ADR-0011: Sistema de módulos

Estado: Aceptada (2026-11-14)

## Contexto

Hay funciones que no todos los usuarios necesitan, como los recibos. Si todas
van siempre visibles, la app se recarga de opciones. Hace falta que cada
usuario active solo las que usa, que el admin pueda probar y publicar una
función sin desplegar, y que más adelante se pueda cobrar un módulo (D11 en
`docs/producto/vision.md`) sin rehacer el modelo. Hoy todos son gratis.

## Decisión

Se elige el enfoque B: el catálogo de módulos vive en la base de datos
(tabla `module`, global) y la activación de cada usuario en `user_module`
(ADR-0002). El código de cada módulo está en `src/modules/<code>/` y
`src/modules/registry.ts` lo une con su fila por `code`.

| Enfoque | Resultado |
|---|---|
| A. Catálogo en código y activación en la base de datos | Descartado: cambiar la visibilidad de un módulo exige desplegar |
| B. Catálogo en la base de datos, administrado desde Administración | **Elegido** |
| C. Feature flags de PostHog | Descartado: ata el producto a la analítica y los bloqueadores de anuncios lo rompen |

- Estados `available`, `beta`, `hidden` y `disabled`; las betas se abren por
  invitación del admin.
- La barrera de acceso es `requireModule(session, code)` en el servidor, con
  404. `isModuleEnabled` en el cliente solo decide qué se muestra.
- Desactivar un módulo conserva sus datos.
- `module.pricing` solo vale `free`. Ampliarlo es una decisión futura.

Las reglas están en `docs/dominio/modulo.md` (`R-MOD`) y
`docs/dominio/recibo.md` (`R-RCB`).

## Consecuencias

- Publicar, ocultar o apagar un módulo es un cambio de estado desde
  Administración, sin despliegue.
- Cada módulo nuevo exige una migración con su fila en `module` con
  `status` = `hidden` y una entrada en el registro de código.
- Una fila sin código no se muestra y un código sin fila no está disponible.
- El admin nunca ve los datos que un usuario guarda dentro de un módulo.
- Cobrar un módulo requerirá ampliar `pricing` y decidir la pasarela (#30).
