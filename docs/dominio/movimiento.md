# Movimiento (`Transaction`), cobro de alquiler y categoría

Estado: reglas de F1 (issue #6). Sale de la sección "Movimiento" de
`borrador-modelo.md`, de sus decisiones Q1, Q2, Q4, P3, P3b, P5, P7 y P8, de
ADR-0002, de ADR-0005 y de `inmueble.md`. Las dudas sin decidir son P-MOV-1 a
P-MOV-6 en `docs/preguntas-abiertas.md`.

Un movimiento es un apunte económico de un inmueble: un ingreso o un gasto. Un
cobro de alquiler (`RentCollection`) es un movimiento de ingreso enlazado a un
contrato de alquiler y desglosado en líneas (Q1). Cada movimiento tiene una
categoría (`Category`), de la lista base o creada por el usuario (P3).

## Campos

### Movimiento (`Transaction`)

| Campo | Código | Tipo | Obligatorio | Nota |
|---|---|---|---|---|
| Identificador | `id` | identificador | Sí | Lo asigna el sistema |
| Propietario | `owner_id` | referencia a `user` | Sí | Usuario de la sesión al crear |
| Inmueble | `propertyId` | referencia a `Property` | Sí | |
| Tipo | `kind` | `income` o `expense` | Sí | Ingreso o gasto |
| Fecha | `date` | fecha (sin hora) | Sí | Día del apunte |
| Importe | `amount` | importe en EUR | Sí | Mayor que 0, con 2 decimales como máximo |
| Categoría | `categoryId` | referencia a `Category` | Sí | |
| Contrato de servicio | `serviceContractId` | referencia a `ServiceContract` | No | |
| Contrato de alquiler | `leaseId` | referencia a `Lease` | No | |
| Justificante | `receiptUrl` | URL | No | Enlace al documento (ADR-0005) |
| Notas | `notes` | texto | No | Texto libre |

### Línea de cobro (`RentCollectionLine`)

| Campo | Código | Tipo | Obligatorio | Nota |
|---|---|---|---|---|
| Identificador | `id` | identificador | Sí | Lo asigna el sistema |
| Cobro | `transactionId` | referencia a `Transaction` | Sí | El cobro al que pertenece |
| Tipo de línea | `lineType` | `baseRent` o `passThrough` | Sí | Renta base o suministro repercutido |
| Importe | `amount` | importe en EUR | Sí | Mayor que 0, con 2 decimales como máximo |
| Tipo de servicio | `serviceType` | `ServiceType` | Solo en `passThrough` | Luz, agua, gas... |
| Gasto de origen | `sourceExpenseId` | referencia a `Transaction` | No | Solo en `passThrough`: la factura repercutida |

### Categoría (`Category`)

| Campo | Código | Tipo | Obligatorio | Nota |
|---|---|---|---|---|
| Identificador | `id` | identificador | Sí | Lo asigna el sistema |
| Propietario | `owner_id` | referencia a `user` | Solo en las propias | Vacío en las categorías base |
| Código | `code` | texto | Solo en las base | Identificador fijo de la lista base |
| Nombre | `name` | texto | Sí | Lo que se muestra en la UI |

Lista base (P3 y P5): luz (`electricity`), agua (`water`), gas (`gas`),
comunidad (`communityFees`), seguro (`insurance`), IBI (`propertyTax`),
hipoteca (`mortgage`), reparaciones (`repairs`), limpieza (`cleaning`), butano
(`butane`) y otros (`other`).

## Reglas

Cada regla es una frase verificable. El código y los tests citan su ID.

### Propiedad y aislamiento

- **R-MOV-01.** Al crear un movimiento, su `owner_id` es el usuario de la
  sesión; el valor que llegue en la petición se ignora. No cambia después.
- **R-MOV-02.** Toda lectura, listado, modificación, borrado, duplicado,
  resumen o exportación de movimientos filtra por `owner_id` igual al usuario
  de la sesión (ADR-0002).
- **R-MOV-03.** `propertyId`, `serviceContractId`, `leaseId`, `categoryId` y
  `sourceExpenseId` solo admiten registros del usuario de la sesión (o
  categorías base); uno de otro usuario se trata como inexistente.
- **R-MOV-04.** Un movimiento de otro usuario se trata como inexistente: la
  operación falla igual que con un `id` que no existe.

### Datos del movimiento

- **R-MOV-05.** `propertyId`, `kind`, `date`, `amount` y `categoryId` son
  obligatorios. Si `date` admite fechas futuras: P-MOV-5.
- **R-MOV-06.** `kind` vale `income` o `expense`; cualquier otro valor se
  rechaza.
- **R-MOV-07.** `amount` es un importe en EUR mayor que 0 y con 2 decimales
  como máximo (P8). El signo lo da `kind`, no el importe.
- **R-MOV-08.** Los importes se guardan y se suman en céntimos enteros, sin
  redondeos de coma flotante.
- **R-MOV-09.** Un movimiento tiene como máximo un contrato enlazado:
  `serviceContractId` o `leaseId`, nunca los dos.
- **R-MOV-10.** El contrato enlazado es del mismo inmueble que el movimiento.
- **R-MOV-11.** Se puede enlazar un contrato de servicio dado de baja; el
  movimiento sigue enlazado al contrato vigente en su fecha (Q4).
- **R-MOV-12.** `receiptUrl`, si tiene valor, es una URL absoluta con esquema
  `http` o `https`; otro esquema se rechaza. La app no comprueba su contenido
  (ADR-0005, igual que R-INM-09 y R-INM-10).
- **R-MOV-13.** `notes` y los textos se guardan sin espacios al principio ni
  al final; un opcional vacío o con solo espacios se guarda sin valor.
- **R-MOV-14.** No se crean movimientos en un inmueble archivado (R-INM-23).
  Editar o borrar los existentes depende de P-MOV-3.

### Cobro de alquiler

- **R-MOV-15.** Un cobro de alquiler es un movimiento con `kind` = `income` y
  `leaseId` con valor, y tiene al menos una línea.
- **R-MOV-16.** Un cobro tiene como máximo una línea `baseRent`.
- **R-MOV-17.** Una línea `passThrough` tiene `serviceType`; una línea
  `baseRent` no tiene `serviceType` ni `sourceExpenseId`.
- **R-MOV-18.** El `amount` de un cobro es la suma de los `amount` de sus
  líneas; no se edita a mano.
- **R-MOV-19.** `sourceExpenseId`, si tiene valor, apunta a un movimiento con
  `kind` = `expense` del mismo inmueble que el cobro. Borrar ese gasto o
  enlazarlo a varias líneas: P-MOV-4.
- **R-MOV-20.** El importe de una línea repercutida no tiene que coincidir con
  el del gasto de origen; la diferencia es la comparativa repercutido frente a
  pagado (Q1).
- **R-MOV-21.** Las líneas solo existen en un cobro: un movimiento que no
  cumple R-MOV-15 no tiene líneas.

### Categorías

- **R-MOV-22.** Las categorías base son las de la lista base, las ve todo
  usuario y nadie las crea, modifica ni borra. Categorías de ingreso y
  categoría del cobro: P-MOV-2.
- **R-MOV-23.** Una categoría propia pertenece al usuario que la crea
  (`owner_id` de la sesión) y solo la ve y usa él.
- **R-MOV-24.** El `name` de una categoría propia es obligatorio y no puede
  quedar vacío ni con solo espacios. Unicidad, renombrado y borrado: P-MOV-1.
- **R-MOV-25.** La hipoteca se apunta como gasto de la categoría `mortgage`;
  no se modela el préstamo (P5).

### Duplicar

- **R-MOV-26.** Duplicar crea un movimiento nuevo con los mismos campos que el
  original salvo `id`; el usuario puede cambiar cualquiera antes de guardar
  (P3b).
- **R-MOV-27.** El duplicado se valida como un alta: cumple todas las reglas
  de este fichero, incluida R-MOV-14.
- **R-MOV-28.** Duplicar un cobro copia sus líneas sin `sourceExpenseId`: cada
  factura se enlaza en su propio cobro.

### Resumen y exportación

- **R-MOV-29.** El neto de un inmueble en un periodo es la suma de `amount` de
  sus ingresos menos la suma de `amount` de sus gastos con `date` dentro del
  periodo (mes o año, P7).
- **R-MOV-30.** Los cobros cuentan como ingresos por su `amount` completo
  (renta base más repercutido).
- **R-MOV-31.** Los movimientos de inmuebles archivados cuentan en los
  resúmenes (R-INM-25).
- **R-MOV-32.** La exportación CSV contiene exactamente los movimientos del
  filtro activo, con una fila por movimiento y las columnas fecha, inmueble
  (`alias`), tipo, categoría, importe, contrato enlazado, justificante y
  notas. Separador y formato decimal: P-MOV-6.

## Casos límite

| Caso | Resultado | Regla |
|---|---|---|
| La petición de alta trae otro `owner_id` | Se usa el de la sesión | R-MOV-01 |
| `propertyId` de un inmueble de otro usuario | Falla como "no existe" | R-MOV-03 |
| `amount` = `0` o `-50` | Se rechaza | R-MOV-07 |
| `amount` = `10.555` | Se rechaza | R-MOV-07 |
| `0.10` + `0.20` | Suma `0.30` exacto | R-MOV-08 |
| Movimiento con `serviceContractId` y `leaseId` | Se rechaza | R-MOV-09 |
| Gasto del piso A enlazado a un contrato del piso B | Se rechaza | R-MOV-10 |
| Factura de luz enlazada a un contrato ya dado de baja | Se acepta | R-MOV-11 |
| `receiptUrl` = `"javascript:alert(1)"` | Se rechaza | R-MOV-12 |
| Nuevo movimiento en un inmueble archivado | Se rechaza | R-MOV-14 |
| Cobro sin líneas | Se rechaza | R-MOV-15 |
| Cobro con dos líneas `baseRent` | Se rechaza | R-MOV-16 |
| Cobro solo con una línea de luz repercutida | Se acepta | R-MOV-15, R-MOV-16 |
| Línea `passThrough` sin `serviceType` | Se rechaza | R-MOV-17 |
| Cobro de 700 base + 45 luz | `amount` = 745 | R-MOV-18 |
| Línea enlazada a un ingreso o a un gasto de otro piso | Se rechaza | R-MOV-19 |
| Luz repercutida 45, factura 52 | Se acepta; diferencia 7 | R-MOV-20 |
| Gasto con líneas | Se rechaza | R-MOV-21 |
| Renombrar o borrar la categoría base `water` | Se rechaza | R-MOV-22 |
| Usar la categoría propia de otro usuario | Falla como "no existe" | R-MOV-03, R-MOV-23 |
| Categoría propia con `name` = `"  "` | Se rechaza | R-MOV-24 |
| Duplicar un movimiento de un inmueble archivado | Se rechaza | R-MOV-27 |
| Duplicar un cobro con luz enlazada a su factura | Copia la línea sin enlace | R-MOV-28 |
| Neto de marzo: cobro 745, luz 52, comunidad 60 | 633 | R-MOV-29, R-MOV-30 |
| Resumen anual de un inmueble archivado en junio | Incluye sus movimientos | R-MOV-31 |

## Permisos

| Acción | Dueño (`owner`) | Otro usuario | Admin (`admin`) |
|---|---|---|---|
| Crear y duplicar movimientos | Sí, si el inmueble no está archivado | No | No, para otro usuario |
| Ver, listar, resumir y exportar | Sí, solo los suyos | No | No ve contenido ajeno |
| Modificar y borrar movimientos | Sí (inmueble archivado: P-MOV-3) | No | No |
| Crear categorías propias | Sí, a su nombre | No aplica | No, para otro usuario |
| Usar categorías propias | Sí | No | No |

- El admin solo ve el número de movimientos de cada usuario en `/admin`, nunca
  importes ni contenido, y no puede suplantar a un usuario (ADR-0002).
- Si el admin elimina una cuenta, se borran sus movimientos y categorías
  propias con ella (R-INM-27).

## Referencias

- Glosario: `docs/producto/glosario.md`.
- Reglas del inmueble: `docs/dominio/inmueble.md`.
- Entidades relacionadas, cada una con su fichero cuando exista:
  `ServiceContract`, `Lease` y `Property`.
