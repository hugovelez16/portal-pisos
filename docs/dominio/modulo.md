# Módulo (`module`) y activación por usuario (`user_module`)

Estado: reglas de F5 (issue #204). Sale de
`docs/producto/2026-11-14-modulos-y-recibos-design.md`, de D11 en
`docs/producto/vision.md`, de ADR-0002 y de ADR-0011.

Un módulo es una función opcional de la app que cada usuario activa si la
necesita. El catálogo de módulos vive en la base de datos y lo administra el
admin; cada usuario guarda qué módulos tiene activados. Todos son gratis por
ahora (D11), pero el modelo permite marcar uno como de pago más adelante. El
primer módulo es Recibos (`docs/dominio/recibo.md`).

## Campos

### Módulo (`module`)

Es el catálogo y es global: no tiene `owner_id`.

| Campo | Código | Tipo | Obligatorio | Nota |
|---|---|---|---|---|
| Código | `code` | texto, clave | Sí | Une la fila con el código, por ejemplo `recibos` |
| Nombre | `name` | texto | Sí | Nombre visible |
| Descripción | `description` | texto | Sí | Texto de la tarjeta del catálogo |
| Estado | `status` | `available`, `beta`, `hidden` o `disabled` | Sí | Ver R-MOD-05 |
| Precio | `pricing` | `free` | Sí | Solo `free` por ahora (D11) |
| Orden | `sortOrder` | entero | Sí | Orden en el catálogo |

### Módulo del usuario (`user_module`)

| Campo | Código | Tipo | Obligatorio | Nota |
|---|---|---|---|---|
| Propietario | `owner_id` | referencia a `user` | Sí | ADR-0002 |
| Módulo | `module_code` | referencia a `module.code` | Sí | |
| Activado | `enabled` | booleano | Sí | `false` si está desactivado; sus datos se conservan |
| Invitación a beta | `betaGranted` | booleano | Sí | `false` por defecto; solo lo cambia el admin |
| Activado el | `enabledAt` | fecha y hora | Sí | Última vez que se activó |

Clave única: (`owner_id`, `module_code`).

## Reglas

Cada regla es una frase verificable. El código y los tests citan su ID.

### Catálogo

- **R-MOD-01.** `module` es global: no tiene `owner_id` y cualquier usuario
  con sesión lee las filas que su estado le deja ver (R-MOD-06).
- **R-MOD-02.** `code` es único, no cambia después del alta y coincide con el
  nombre de la carpeta `src/modules/<code>/` y con la entrada de
  `src/modules/registry.ts`.
- **R-MOD-03.** `pricing` solo admite `free`. Para cobrar un módulo habrá que
  ampliar el valor en una issue aparte; ningún código decide por `pricing`
  hoy.
- **R-MOD-04.** La migración que añade un módulo inserta su fila con `status`
  = `hidden`. El admin lo publica cambiando el estado, sin desplegar.

### Estados y visibilidad

- **R-MOD-05.** `status` tiene cuatro valores con esta visibilidad y uso:

  | `status` | Quién lo ve en el catálogo | Quién lo puede usar |
  |---|---|---|
  | `available` | Todos | Quien lo active |
  | `beta` | Las cuentas con `betaGranted` y el admin | Las cuentas con `betaGranted` que lo activen |
  | `hidden` | Solo el admin | Solo el admin |
  | `disabled` | Nadie | Nadie, aunque lo tuviera activo |

- **R-MOD-06.** El catálogo (`/modulos`) muestra una tarjeta por cada módulo
  visible para el usuario según R-MOD-05, ordenadas por `sortOrder`. Los
  `beta` llevan la etiqueta "Beta".
- **R-MOD-07.** Si la base de datos tiene una fila sin entrada en el registro
  de código, el módulo no se muestra. Si el registro tiene una entrada sin
  fila, el módulo no está disponible.

### Activar y desactivar

- **R-MOD-08.** Un usuario solo activa un módulo que ve según R-MOD-05. Activar
  uno que no ve se trata como inexistente (404).
- **R-MOD-09.** Activar crea la fila de `user_module` si no existe, con
  `enabled` = `true` y `enabledAt` = ahora. Si existe, pone `enabled` =
  `true` y actualiza `enabledAt`.
- **R-MOD-10.** Desactivar pone `enabled` = `false`. No borra ningún dato del
  módulo y el catálogo avisa antes de que los datos se conservan.
- **R-MOD-11.** Activar o desactivar un módulo ya en ese estado no cambia
  nada ni falla (idempotente).
- **R-MOD-12.** Al volver a activar un módulo, el usuario recupera todos los
  datos que tenía.
- **R-MOD-13.** Cambiar `status` a `disabled` no borra filas de `user_module`
  ni datos de módulo. Si el estado vuelve a uno visible, quien lo tenía
  activo lo recupera.

### Betas por invitación

- **R-MOD-14.** Solo el admin cambia `betaGranted`, desde la subpágina
  "Módulos" de Administración. La petición de un usuario no puede fijarlo.
- **R-MOD-15.** Invitar a una cuenta crea la fila de `user_module` con
  `enabled` = `false` y `betaGranted` = `true` si no existía; el usuario
  activa el módulo después. Quitar la invitación pone `betaGranted` = `false`
  y `enabled` = `false`, y conserva los datos.
- **R-MOD-16.** `betaGranted` solo importa mientras `status` = `beta`.
  Con otro estado se ignora y se conserva.

### Control de acceso

- **R-MOD-17.** `requireModule(session, code)`, en `src/server/auth/`, se
  llama en cada ruta y en cada acción de servidor de un módulo. Responde 404
  si se cumple cualquiera de estas condiciones:
  - el módulo no existe o su `status` es `disabled`;
  - el usuario no tiene acceso según R-MOD-05;
  - el usuario no tiene `enabled` = `true`.
- **R-MOD-18.** El admin accede a un módulo `hidden` o `beta` si lo tiene
  activado; el resto de condiciones de R-MOD-17 no cambia para él.
- **R-MOD-19.** En el cliente, `isModuleEnabled` solo decide qué se muestra
  (menú, botones, ajustes). No es una barrera de seguridad: la barrera es
  R-MOD-17.
- **R-MOD-20.** Cada módulo aporta al registro sus entradas de menú, sus
  botones en otras pantallas, sus secciones de Ajustes, sus textos de ayuda
  por página y sus pasos del tutorial. Con el módulo inactivo no aparece
  ninguno.

### Aislamiento y permisos

- **R-MOD-21.** Al crear `user_module`, su `owner_id` es el usuario de la
  sesión; el valor que llegue en la petición se ignora (ADR-0002). La
  excepción es la invitación a una beta del admin (R-MOD-15), que fija el
  `owner_id` de la cuenta invitada.
- **R-MOD-22.** Toda lectura y escritura de `user_module` por un usuario
  filtra por su `owner_id`. Las tablas de cada módulo filtran igual.
- **R-MOD-23.** Editar el catálogo (estado, nombre, descripción, orden) y
  gestionar invitaciones es solo para el admin y pasa por
  `src/server/auth/authorization.ts`.
- **R-MOD-24.** El admin ve en Administración cuántas cuentas tienen activo
  cada módulo y qué cuentas están invitadas a cada beta. Nunca ve los datos
  que el usuario guarda dentro del módulo (ADR-0002).
- **R-MOD-25.** Si se elimina una cuenta, se borran sus filas de
  `user_module` y los datos de sus módulos con ella (R-USR-25). Esos datos
  entran también en la exportación de cuenta (R-USR-29).

## Casos límite

| Caso | Resultado | Regla |
|---|---|---|
| Un usuario activa un módulo `hidden` | 404 | R-MOD-08 |
| Un usuario sin invitación activa un `beta` | 404 | R-MOD-08 |
| Activar un módulo ya activo | No cambia nada | R-MOD-11 |
| Desactivar y volver a activar | Recupera sus datos | R-MOD-10, R-MOD-12 |
| Ruta de un módulo con `enabled` = `false` | 404 | R-MOD-17 |
| Módulo `disabled` que el usuario tenía activo | 404 en sus rutas; datos intactos | R-MOD-13, R-MOD-17 |
| `disabled` pasa a `available` | Quien lo tenía activo lo recupera | R-MOD-13 |
| Petición de alta con otro `owner_id` | Se usa el de la sesión | R-MOD-21 |
| Un usuario pone `betaGranted` = `true` en su fila | Se rechaza | R-MOD-14 |
| Se quita la invitación a un `beta` activo | `enabled` = `false`; datos conservados | R-MOD-15 |
| Fila en `module` sin entrada en el registro | No se muestra | R-MOD-07 |
| Entrada en el registro sin fila en `module` | No disponible | R-MOD-07 |
| Admin con un `hidden` sin activarlo | 404 | R-MOD-18 |
| Admin consulta datos de un módulo de otro usuario | Falla como "no existe" | R-MOD-24 |
| Cuenta eliminada | Se borra su `user_module` | R-MOD-25 |

## Permisos

| Acción | Usuario | Otro usuario | Admin |
|---|---|---|---|
| Ver el catálogo | Sí, lo visible según su estado | No aplica | Sí, todo salvo `disabled` |
| Activar y desactivar | Sí, sobre sus módulos | No | Sí, sobre los suyos |
| Editar el catálogo | No | No | Sí |
| Invitar a una beta | No | No | Sí |
| Ver cuántas cuentas lo usan | No | No | Sí |

## Referencias

- Diseño: `docs/producto/2026-11-14-modulos-y-recibos-design.md`.
- Decisión: `docs/decisiones/ADR-0011-modulos.md`.
- Usuario y admin: `docs/dominio/usuario.md`; aislamiento: ADR-0002.
- Primer módulo: `docs/dominio/recibo.md`.
