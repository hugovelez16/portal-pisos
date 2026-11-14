# Recibo (`receipt`) del módulo Recibos

Estado: reglas de F5 (issue #204). Sale de
`docs/producto/2026-11-14-modulos-y-recibos-design.md`, de `modulo.md`, de
`movimiento.md` (R-MOV-07, R-MOV-15, R-MOV-16) y de ADR-0002. Los IDs son
`R-RCB` porque `R-REC` ya lo usan los recurrentes.

El módulo Recibos (`code` = `recibos`, R-MOD-02) tiene dos modalidades. El
recibo **informal** es un justificante rápido que no se guarda. El recibo
**formal** está numerado, queda guardado y no se edita ni se borra. Los datos
salen de un cobro de alquiler (`docs/dominio/alquiler.md`) o se escriben en un
formulario en blanco.

## Campos

### Datos para recibos (quien cobra)

Sección "Datos para recibos" de Ajustes, visible con el módulo activo. Es
propia de cada usuario y filtra por `owner_id`.

| Campo | Código | Tipo | Obligatorio | Nota |
|---|---|---|---|---|
| Nombre o razón social | `issuerName` | texto | Para emitir formal | |
| NIF | `issuerId` | texto | Para emitir formal | |
| Domicilio | `issuerAddress` | texto | Para emitir formal | |

### Recibo formal (`receipt`)

| Campo | Código | Tipo | Obligatorio | Nota |
|---|---|---|---|---|
| Propietario | `owner_id` | referencia a `user` | Sí | ADR-0002 |
| Número | `number` | entero | Sí | Correlativo por usuario; se muestra como `R-0001` |
| Fecha de emisión | `issueDate` | fecha | Sí | |
| Periodo | `period` | texto | Sí | A qué corresponde, por ejemplo "Noviembre 2026" |
| Importe | `amount` | céntimos | Sí | Mayor que 0 |
| Concepto | `concept` | texto | Sí | |
| Nombres de los pagadores | `payerNames` | texto | Sí | Copia al emitir |
| NIF de los pagadores | `payerIds` | texto | No | Copia al emitir |
| Quien cobra | `issuerName`, `issuerId`, `issuerAddress` | texto | Sí | Copia de los datos para recibos al emitir |
| Dirección del inmueble | `propertyAddress` | texto | Sí | Copia al emitir |
| Cobro de origen | `transactionId` | referencia a `Transaction` | No | Pasa a vacío si se borra el cobro |
| Anulado el | `voidedAt` | fecha y hora | No | Con valor, el recibo está anulado |

Clave única: (`owner_id`, `number`).

### Recibo informal

No tiene tabla. Campos del formulario: fecha, importe, asunto, quién paga y
quién cobra.

## Reglas

Cada regla es una frase verificable. El código y los tests citan su ID.

### Acceso y aislamiento

- **R-RCB-01.** Todas las rutas y acciones de Recibos (`/recibos`,
  `/recibos/[id]`, el formulario de recibo informal y la sección "Datos para
  recibos") llaman a `requireModule(session, 'recibos')` (R-MOD-17). Con el
  módulo inactivo o `disabled` responden 404.
- **R-RCB-02.** Al crear un recibo, su `owner_id` es el usuario de la sesión;
  el valor que llegue en la petición se ignora. No cambia después.
- **R-RCB-03.** Toda lectura, listado, emisión, anulación e impresión de
  recibos filtra por `owner_id` igual al usuario de la sesión (ADR-0002). Un
  recibo de otro usuario se trata como inexistente (404).
- **R-RCB-04.** `transactionId` solo admite un cobro del usuario de la sesión;
  uno de otro usuario se trata como inexistente.

### Entrada del formulario

- **R-RCB-05.** Desde un cobro, el detalle ofrece dos botones, "Generar recibo
  informal" y "Generar recibo formal". Ambos rellenan el formulario con la fecha
  del cobro, el importe total, el asunto, todos los inquilinos del contrato como
  pagadores, el nombre del usuario como quien cobra y la dirección del inmueble.
- **R-RCB-06.** El asunto propuesto sale de las líneas del cobro: la línea
  `baseRent` da "Renta <mes> <año>" y cada línea `passThrough` añade
  "+ <servicio> repercutido" (R-MOV-16). Ejemplo: "Renta noviembre 2026 +
  agua repercutida".
- **R-RCB-07.** Desde el menú "Recibos" el formulario se abre en blanco. En
  los dos casos todos los campos se pueden retocar antes de imprimir o emitir.
- **R-RCB-08.** El botón "Generar recibo" solo aparece con el módulo activo
  (R-MOD-19, R-MOD-20).

### Recibo informal

- **R-RCB-09.** Un recibo informal no se guarda: no hay tabla ni numeración,
  y generarlo no cambia ningún dato.
- **R-RCB-10.** La hoja informal es A7 (74 x 105 mm), con `@page { size: A7 }`
  y un recuadro para la firma. Se imprime o se guarda como PDF desde el
  diálogo de impresión del navegador, sin librerías nuevas.
- **R-RCB-11.** El importe de un recibo informal es mayor que 0, con 2
  decimales como máximo (R-MOV-07).

### Recibo formal

- **R-RCB-12.** Para emitir un recibo formal hacen falta `issuerName`,
  `issuerId` e `issuerAddress` en los datos para recibos. Si falta alguno, no
  se emite y se avisa con un enlace a Ajustes.
- **R-RCB-13.** `amount` es un importe mayor que 0, con 2 decimales como
  máximo (R-MOV-07), guardado en céntimos.
- **R-RCB-14.** `number` es el siguiente del usuario (máximo actual más 1, o 1
  si no hay recibos) y se asigna en la misma transacción que el alta. La
  numeración es correlativa y sin huecos, y se cuenta por usuario.
- **R-RCB-15.** Dos emisiones simultáneas del mismo usuario obtienen números
  distintos y correlativos; ninguna falla por duplicado ni deja un hueco.
- **R-RCB-16.** Al emitir se copian `payerNames`, `payerIds`, `issuerName`,
  `issuerId`, `issuerAddress` y `propertyAddress`. Si después cambian el
  inquilino, el inmueble o los datos para recibos, el recibo emitido no
  cambia.
- **R-RCB-17.** Un recibo emitido no se edita ni se borra. Ninguna ruta ni
  acción lo permite, tampoco para el admin.
- **R-RCB-18.** Anular pone `voidedAt` = ahora. El recibo conserva su número,
  se muestra "Anulado" y no se reutiliza el número.
- **R-RCB-19.** Anular un recibo ya anulado no cambia nada ni falla
  (idempotente); `voidedAt` conserva el primer valor.
- **R-RCB-20.** Si se borra el cobro de origen, el recibo se conserva y
  `transactionId` pasa a vacío.
- **R-RCB-21.** Desactivar el módulo no borra recibos. Al volver a activarlo,
  los recibos formales siguen ahí (R-MOD-10, R-MOD-12).
- **R-RCB-22.** La hoja formal es A4 y contiene: número, fecha y periodo;
  "Recibí de [pagadores] la cantidad de [importe en cifra] EUR ([importe en
  letra])"; el concepto y el inmueble; los datos de quien cobra; y un recuadro
  para la firma. Un recibo anulado se imprime con la marca "Anulado".
- **R-RCB-23.** El importe en letra se calcula a partir de `amount`: 800,00
  da "ochocientos euros" y 12,50 da "doce euros con cincuenta céntimos".

### Pantallas

- **R-RCB-24.** `/recibos` lista número, fecha, pagador, importe y estado, con
  filtro por inmueble, solo de los recibos del usuario.
- **R-RCB-25.** `/recibos/[id]` muestra el recibo con los botones Imprimir y
  Anular. Anular pide confirmación y no aparece en un recibo ya anulado.
- **R-RCB-26.** El detalle del cobro enlaza a sus recibos formales, si los
  hay y el módulo está activo.

### Permisos y cuenta

- **R-RCB-27.** El admin no ve recibos ni datos para recibos de otros
  usuarios; solo el número de cuentas con el módulo activo (R-MOD-24).
- **R-RCB-28.** Si se elimina una cuenta, se borran sus recibos y sus datos
  para recibos con ella (R-USR-25). La exportación de cuenta los incluye
  (R-USR-29).

## Casos límite

| Caso | Resultado | Regla |
|---|---|---|
| Ruta de `recibos` con el módulo inactivo o `disabled` | 404 | R-RCB-01 |
| Recibo formal sin datos para recibos | No se emite; aviso con enlace a Ajustes | R-RCB-12 |
| Recibo de otro usuario | 404 | R-RCB-03 |
| Petición de alta con otro `owner_id` | Se usa el de la sesión | R-RCB-02 |
| `transactionId` de un cobro de otro usuario | Falla como "no existe" | R-RCB-04 |
| Dos emisiones a la vez | Números distintos y correlativos, sin duplicados | R-RCB-15 |
| Primer recibo del usuario | `number` = 1, se muestra `R-0001` | R-RCB-14 |
| Otro usuario emite su primer recibo | También `number` = 1 | R-RCB-14 |
| `amount` = `0`, `-50` o `10.555` | Se rechaza | R-RCB-11, R-RCB-13 |
| Cambia el nombre del inquilino tras emitir | El recibo conserva el nombre | R-RCB-16 |
| Editar o borrar un recibo emitido | Se rechaza | R-RCB-17 |
| Anular un recibo y emitir otro | El anulado conserva su número; el nuevo toma el siguiente | R-RCB-14, R-RCB-18 |
| Anular un recibo ya anulado | No cambia nada | R-RCB-19 |
| Se borra el cobro de un recibo formal | Recibo conservado; `transactionId` vacío | R-RCB-20 |
| Se desactiva el módulo y se vuelve a activar | Los recibos siguen ahí | R-RCB-21 |
| Cobro con renta y agua repercutida | Asunto "Renta noviembre 2026 + agua repercutida" | R-RCB-06 |
| Cobro con varios inquilinos | Todos como pagadores | R-RCB-05 |
| Importe 800,00 | "ochocientos euros" | R-RCB-23 |
| Informal sin guardar | No queda nada en la base de datos | R-RCB-09 |
| Cuenta eliminada | Se borran sus recibos | R-RCB-28 |

## Permisos

| Acción | Dueño (`owner`) | Otro usuario | Admin |
|---|---|---|---|
| Generar recibo informal | Sí, con el módulo activo | No | No, para otro usuario |
| Editar datos para recibos | Sí, los suyos | No | No |
| Emitir y listar recibos formales | Sí, los suyos | No | No ve contenido ajeno |
| Anular un recibo formal | Sí, los suyos | No | No |
| Editar o borrar un recibo emitido | No | No | No |

## Referencias

- Diseño: `docs/producto/2026-11-14-modulos-y-recibos-design.md`.
- Módulos: `docs/dominio/modulo.md`; cobros: `docs/dominio/movimiento.md` y
  `docs/dominio/alquiler.md`.
- Glosario: `docs/producto/glosario.md`.
