# Apunte recurrente (`RecurringTemplate`)

Estado: reglas de la issue #21. Sustituye la decisión P3b de
`borrador-modelo.md` (antes "sin recurrencia en v1"), con las decisiones del
usuario del 2026-11-13. Se apoya en `movimiento.md`, `contrato-servicio.md` y
`alquiler.md`.

Una plantilla recurrente **propone** movimientos periódicos de un inmueble
(comunidad mensual, seguro anual, IBI, renta del alquiler). Nada se apunta
solo: al llegar su fecha, la ocurrencia sale como pendiente y el usuario la
confirma, con el formulario de alta prellenado y editable, o la omite.

## Campos

| Campo | Código | Tipo | Obligatorio | Nota |
|---|---|---|---|---|
| Identificador | `id` | identificador | Sí | Lo asigna el sistema |
| Propietario | `owner_id` | referencia a `user` | Sí | Usuario de la sesión al crear |
| Inmueble | `propertyId` | referencia a `Property` | Sí | No cambia tras el alta |
| Tipo | `kind` | `income` o `expense` | Sí | |
| Categoría | `categoryId` | referencia a `Category` | Sí | |
| Importe | `amount` | importe en EUR | Sí, salvo con `leaseId` | Con `leaseId` va vacío (R-REC-12) |
| Periodicidad | `periodicity` | enumerado | Sí | Valores de R-SRV-12 |
| Día del mes | `dayOfMonth` | entero de 1 a 31 | Sí | En un mes más corto, el último día |
| Primera fecha | `startDate` | fecha | Sí | Primera ocurrencia |
| Fecha de fin | `endDate` | fecha | No | Última fecha que puede proponerse |
| Contrato de servicio | `serviceContractId` | referencia a `ServiceContract` | No | |
| Contrato de alquiler | `leaseId` | referencia a `Lease` | No | No cambia tras el alta |
| Notas | `notes` | texto | No | Pasan al movimiento al confirmar |
| Próxima fecha | `nextDate` | fecha | Sí | La calcula el sistema |
| Pausada | `paused` | sí o no | Sí | Por defecto, no |

## Reglas

### Propiedad y aislamiento

- **R-REC-01.** Al crear una plantilla, su `owner_id` es el usuario de la
  sesión; el valor que llegue en la petición se ignora. No cambia después.
- **R-REC-02.** Toda lectura, listado, alta, edición, pausa, borrado,
  pendiente, confirmación, omisión o exportación de plantillas filtra por
  `owner_id` igual al usuario de la sesión (ADR-0002).
- **R-REC-03.** `propertyId`, `categoryId`, `serviceContractId` y `leaseId`
  solo admiten registros del usuario de la sesión (o categorías base); uno de
  otro usuario se trata como inexistente.
- **R-REC-04.** Una plantilla de otro usuario se trata como inexistente.

### Datos de la plantilla

- **R-REC-05.** `propertyId`, `kind`, `categoryId`, `periodicity`,
  `dayOfMonth` y `startDate` son obligatorios; `amount` también, salvo en
  R-REC-12.
- **R-REC-06.** La categoría es del mismo `kind` que la plantilla (R-MOV-37)
  y no está archivada al crear la plantilla o al cambiarle la categoría
  (R-MOV-41).
- **R-REC-07.** `amount` cumple R-MOV-07 y se guarda en céntimos (R-MOV-08).
- **R-REC-08.** `periodicity` es uno de los valores de R-SRV-12: mensual,
  bimestral, trimestral, semestral o anual (1, 2, 3, 6 o 12 meses).
- **R-REC-09.** `dayOfMonth` es un entero de 1 a 31. El día de `startDate`
  es `dayOfMonth` o, si el mes de `startDate` es más corto, su último día.
- **R-REC-10.** `endDate`, si tiene valor, es igual o posterior a
  `startDate`.
- **R-REC-11.** Como mucho un contrato enlazado, `serviceContractId` o
  `leaseId` (R-MOV-09), del mismo inmueble que la plantilla (R-MOV-10).
- **R-REC-12.** Una plantilla con `leaseId` es de `kind` = `income`,
  periodicidad mensual (R-ALQ-33) y categoría base `rent` (R-MOV-38), y no
  guarda `amount`: el importe es el `baseRent` del contrato al confirmar.
- **R-REC-13.** `notes` se guarda sin espacios al principio ni al final; vacío
  o con solo espacios queda sin valor (R-MOV-13).

### Serie de fechas

- **R-REC-14.** La ocurrencia n (n = 0, 1, 2...) cae en el mes de `startDate`
  más n veces el paso de la periodicidad, el día `dayOfMonth` o, si ese mes es
  más corto, su último día. Se calcula siempre desde `startDate`, sin
  arrastrar el recorte: 31 de enero, 28 (o 29) de febrero, 31 de marzo.
- **R-REC-15.** Al crear la plantilla, `nextDate` es `startDate`.
- **R-REC-16.** Al editar periodicidad, día o primera fecha, `nextDate` pasa
  a la primera ocurrencia de la nueva serie igual o posterior al `nextDate`
  anterior. Un periodo ya confirmado u omitido no se vuelve a proponer.

### Pendientes

- **R-REC-17.** Una ocurrencia D se propone si se cumplen todas:
  - D es igual o anterior a hoy (hora de España) y no anterior a `nextDate`;
  - la plantilla no está pausada;
  - el inmueble no está archivado (R-MOV-14);
  - `endDate` está vacía o D es igual o anterior;
  - el contrato de servicio enlazado no tiene `endDate` o es igual o
    posterior a D;
  - el contrato de alquiler enlazado está vigente en D (R-ALQ-13, R-ALQ-31).
- **R-REC-18.** Si hay varios periodos atrasados, sale una pendiente por cada
  ocurrencia propuesta, en orden de fecha. Solo la más antigua de cada
  plantilla admite Confirmar u Omitir.
- **R-REC-19.** Nada se apunta solo: no hay tareas programadas que inserten
  movimientos. Un movimiento solo existe si el usuario guarda la confirmación.
- **R-REC-20.** Las plantillas y sus pendientes no suman en los resúmenes;
  solo cuentan los movimientos ya confirmados (R-MOV-29).

### Confirmar y omitir

- **R-REC-21.** Confirmar abre el formulario de alta prellenado con el
  inmueble, el tipo, la categoría, el importe, el contrato, las notas y la
  fecha de la ocurrencia. El usuario puede cambiar cualquier campo y el
  movimiento se valida como un alta: todas las reglas de `movimiento.md`,
  como en R-MOV-27.
- **R-REC-22.** Guardar la confirmación crea el movimiento y avanza
  `nextDate` a la ocurrencia siguiente a la confirmada, en la misma
  operación. Si esa ocurrencia ya no es la pendiente más antigua (por
  ejemplo, se confirmó en otra pestaña), no se crea nada y se avisa.
- **R-REC-23.** Omitir avanza `nextDate` a la ocurrencia siguiente sin crear
  ningún movimiento.
- **R-REC-24.** Confirmar una plantilla de alquiler abre el formulario de
  cobro (R-MOV-15) con una única línea `baseRent` por el `baseRent` vigente
  del contrato al confirmar (R-MOV-16). Los repercutidos se añaden a mano
  antes de guardar.
- **R-REC-25.** Pausar deja de proponer ocurrencias sin cambiar `nextDate`.
  Al reanudar, los periodos atrasados salen como pendientes (R-REC-18).
- **R-REC-26.** Las plantillas de un inmueble archivado están en solo
  lectura: no se crean, editan, pausan, borran, confirman ni omiten
  (R-MOV-14, R-INM-23).

### Desde un contrato

- **R-REC-27.** "Hacer recurrente" en un contrato de servicio con
  `referenceAmount` y `periodicity` abre la plantilla prellenada: gasto,
  importe y periodicidad del contrato, enlace al contrato y, si existe, la
  categoría base con el mismo código que su `serviceType` (R-SRV-14).
- **R-REC-28.** "Hacer recurrente" en un contrato de alquiler vigente abre la
  plantilla prellenada según R-REC-12, enlazada al contrato.

### Borrado y exportación

- **R-REC-29.** Borrar una plantilla no cambia los movimientos que ya creó.
- **R-REC-30.** Borrar el inmueble, el contrato enlazado o la cuenta borra sus
  plantillas (R-INM-27, R-USR-25).
- **R-REC-31.** Una categoría propia usada por una plantilla no se borra, se
  archiva (R-MOV-41). Si la plantilla tiene una categoría archivada, la
  confirmación pide elegir otra.
- **R-REC-32.** El ZIP de exportación (R-USR-45) incluye
  `plantillas-recurrentes.csv` con una fila por plantilla.

## Casos límite

| Caso | Resultado | Regla |
|---|---|---|
| La petición de alta trae otro `owner_id` | Se usa el de la sesión | R-REC-01 |
| Plantilla con el inmueble o la categoría de otro usuario | Falla como "no existe" | R-REC-03 |
| Gasto con la categoría `rent` | Se rechaza | R-REC-06 |
| `amount` = `0` o `10.555` | Se rechaza | R-REC-07 |
| Periodicidad semanal | Se rechaza | R-REC-08 |
| `dayOfMonth` = 31 y `startDate` = 2027-02-28 | Se acepta | R-REC-09 |
| `dayOfMonth` = 15 y `startDate` = 2027-02-10 | Se rechaza | R-REC-09 |
| `endDate` anterior a `startDate` | Se rechaza | R-REC-10 |
| Plantilla con contrato de servicio y de alquiler | Se rechaza | R-REC-11 |
| Plantilla de alquiler con importe o como gasto | Se rechaza | R-REC-12 |
| Mensual desde el 31 de enero de 2028 | 31-01, 29-02, 31-03 | R-REC-14 |
| Anual desde el 29 de febrero de 2028 | 28-02-2029, 29-02-2032 al cuarto año | R-REC-14 |
| Mensual desde el 1 de enero, `nextDate` el 1 de mayo; pasa a trimestral | `nextDate` el 1 de julio | R-REC-16 |
| Mensual con tres meses sin confirmar | Tres pendientes, la más antigua primero | R-REC-18 |
| Confirmar la segunda pendiente antes de la primera | Se rechaza | R-REC-18 |
| Plantilla pausada o de un inmueble archivado | Sin pendientes | R-REC-17, R-REC-25 |
| Ocurrencia posterior a `endDate` de la plantilla | No se propone | R-REC-17 |
| Contrato de servicio dado de baja el 10 y ocurrencia el 15 | No se propone | R-REC-17 |
| Contrato de alquiler rescindido antes de la ocurrencia | No se propone | R-REC-17 |
| Confirmar con el importe cambiado a 61 | Se crea por 61 | R-REC-21 |
| Confirmar dos veces la misma ocurrencia | La segunda no crea nada | R-REC-22 |
| Omitir | Avanza sin crear movimiento | R-REC-23 |
| Renta subida a 720 antes de confirmar | Línea `baseRent` de 720 | R-REC-24 |
| Borrar una plantilla con movimientos confirmados | Los movimientos siguen | R-REC-29 |
| Borrar una categoría propia usada solo por una plantilla | Se archiva | R-REC-31 |

## Permisos

| Acción | Dueño (`owner`) | Otro usuario | Admin (`admin`) |
|---|---|---|---|
| Crear, editar, pausar y borrar plantillas | Sí, si el inmueble no está archivado (R-REC-26) | No | No, para otro usuario |
| Ver plantillas y pendientes | Sí, solo las suyas | No | No ve contenido ajeno |
| Confirmar u omitir | Sí, si el inmueble no está archivado | No | No |

- El admin no ve plantillas ni puede suplantar a un usuario (ADR-0002).
- Si se elimina una cuenta, se borran sus plantillas con ella (R-USR-25).

## Referencias

- Movimiento y cobro: `docs/dominio/movimiento.md`; categorías:
  `docs/dominio/categoria.md`.
- Contratos: `docs/dominio/contrato-servicio.md` y `docs/dominio/alquiler.md`.
