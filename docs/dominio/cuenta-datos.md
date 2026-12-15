# Eliminación y exportación de la cuenta (`user`)

Estado: reglas de F1 (issues #7, #50 y #209). Salen de `docs/dominio/usuario.md`,
de ADR-0002, ADR-0009 y de la decisión D12 de `docs/producto/vision.md`. Los
campos de la cuenta (`deletionScheduledAt` incluido) están en
[usuario.md](usuario.md).

## Reglas

Cada regla es una frase verificable. El código y los tests citan su ID.

### Eliminación de la cuenta

- **R-USR-24.** El usuario puede eliminar su propia cuenta desde la app
  (D12), y el admin puede eliminar otras cuentas desde `/admin` (R-USR-36).
- **R-USR-25.** Eliminar una cuenta borra la cuenta y todos sus datos:
  inmuebles con sus contratos de servicio, contratos de alquiler,
  movimientos y vínculos, más contactos, inquilinos, categorías y roles
  propios, comentarios (R-COM-10) y sesiones. También borra sus filas de
  `user_module` y los datos de sus módulos (R-MOD-25): los recibos
  (`receipt`) y los datos para recibos (R-RCB-28). R-INM-14 no aplica
  (R-INM-27).
- **R-USR-26.** Una vez ejecutada (R-USR-42 o R-USR-43), la eliminación es
  definitiva: no se puede deshacer desde la app.
- **R-USR-27.** Tras eliminar una cuenta, su `email` queda libre para un alta
  nueva, que empieza sin datos.
- **R-USR-28.** Eliminar una cuenta no afecta a los datos de ninguna otra.
- **R-USR-40.** Para eliminar su cuenta, el usuario escribe su `email`; si no
  coincide (sin distinguir mayúsculas), se rechaza.
- **R-USR-41.** Al confirmar, `deletionScheduledAt` toma el momento actual
  más 30 días y se cierran las sesiones de la cuenta. Iniciar sesión antes de
  esa fecha cancela la eliminación y deja `deletionScheduledAt` vacío.
- **R-USR-42.** Llegada `deletionScheduledAt` sin cancelar, se borra todo
  según R-USR-25.
  - Cómo se ejecuta (decisión del usuario, 2026-11-12): una tarea de la
    propia app, registrada en `src/instrumentation.ts`, borra al arrancar y
    cada hora las cuentas vencidas, con el mismo borrado que `/admin`
    (R-USR-43). Sin cron ni contenedores nuevos; basta una sola instancia.
  - Llegada la fecha, iniciar sesión ya no cancela ni deja entrar.
- **R-USR-43.** La eliminación desde `/admin` es inmediata, sin plazo.
- **R-USR-44.** Los datos borrados siguen en los backups hasta que esas
  copias rotan según la retención de ADR-0009 (7 diarias y 4 semanales); no
  se borran a mano de las copias. La política de privacidad lo explica.

### Exportación de datos

- **R-USR-29.** El usuario puede exportar todos sus datos desde la app (D12).
  La exportación incluye los recibos (`receipt`) y los datos para recibos
  (R-RCB-28), y los datos de sus módulos activos.
- **R-USR-30.** La exportación contiene solo los datos del usuario de la
  sesión (R-USR-13) e incluye sus datos de cuenta (`name`, `email`,
  `createdAt`), nunca la contraseña.
- **R-USR-31.** El admin no puede exportar los datos de otra cuenta.
- **R-USR-45.** La exportación es un ZIP con un CSV por entidad, con el
  formato de R-MOV-32: separador `;`, coma decimal y UTF-8 con BOM.

## Casos límite

| Caso | Resultado | Regla |
|---|---|---|
| Eliminar la cuenta escribiendo otro email | Se rechaza | R-USR-40 |
| Entrar 10 días después de pedir la eliminación | Se cancela; conserva sus datos | R-USR-41 |
| Pasan 30 días sin entrar | Se borra todo, movimientos incluidos | R-USR-25, R-USR-42 |
| Cuenta con el módulo Recibos activo, con recibos emitidos | Se borran `user_module`, recibos y datos para recibos | R-USR-25, R-MOD-25, R-RCB-28 |
| Alta con el email de una cuenta eliminada | Se acepta, sin datos | R-USR-27 |
| Exportar con otro `owner_id` en la petición | Exporta solo los datos de la sesión | R-USR-30 |
| Exportar con recibos emitidos | El ZIP incluye sus recibos y datos para recibos | R-USR-29, R-RCB-28 |

## Permisos

| Acción | Usuario sobre su cuenta | Otro usuario | Admin sobre otra cuenta |
|---|---|---|---|
| Eliminar la cuenta | Sí, con plazo (R-USR-41) | No | Sí, salvo a un admin (R-USR-36) |
| Exportar datos | Sí, los suyos | No | No |

## Referencias

- Campos y resto de reglas de la cuenta: `docs/dominio/usuario.md`.
- Datos de módulos y recibos: R-MOD-25 en `docs/dominio/modulo.md` y R-RCB-28
  en `docs/dominio/recibo.md`.
- Decisiones: ADR-0002, ADR-0009, D12.
