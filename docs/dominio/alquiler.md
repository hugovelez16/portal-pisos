# Alquiler: inquilino (`Tenant`) y contrato de alquiler (`Lease`)

Estado: reglas de F1 (issues #5 y #50), de `borrador-modelo.md` (Q1, Q2, P2,
P7 y P8), ADR-0002, ADR-0004, ADR-0005, `inmueble.md` y decisiones del usuario
(2026-11-10). Estancias de precio total: #248.

Un inquilino es una persona de la agenda de inquilinos del usuario. Un
contrato de alquiler une un inmueble (`Property`) con su inquilino titular,
durante unas fechas y por una renta base. Los cobros (`RentCollection`) y los
movimientos (`Transaction`) pueden referirse a un contrato de alquiler; sus
reglas van en sus ficheros.

## Campos

### Inquilino (`Tenant`)

| Campo | Código | Tipo | Obligatorio | Nota |
|---|---|---|---|---|
| Identificador | `id` | identificador | Sí | Lo asigna el sistema |
| Propietario | `owner_id` | referencia a `user` | Sí | Usuario de la sesión al crear |
| Nombre | `name` | texto | Sí | Nombre y apellidos |
| Tipo de documento | `idType` | `dni`, `nie`, `passport` u `other` | Con `idNumber` | R-ALQ-24 |
| Número de documento | `idNumber` | texto | Con `idType` | Formato en R-ALQ-25 y R-ALQ-26 |
| Teléfono | `phone` | texto | No | Formato en R-ALQ-27 |
| Email | `email` | email | No | Formato en R-ALQ-27 |
| Enlaces | `links` | lista de enlaces | No | Documento de identidad (R-ENL-01) |
| Notas | `notes` | texto | No | Texto libre |
| Archivado | `archivedAt` | fecha y hora | No | Vacío: activo (R-ALQ-28) |

### Contrato de alquiler (`Lease`)

| Campo | Código | Tipo | Obligatorio | Nota |
|---|---|---|---|---|
| Identificador | `id` | identificador | Sí | Lo asigna el sistema |
| Propietario | `owner_id` | referencia a `user` | Sí | Usuario de la sesión al crear |
| Inmueble | `propertyId` | referencia a `Property` | Sí | |
| Inquilinos | `tenantIds` | lista de `Tenant` | Sí | Uno o más cotitulares (R-ALQ-17) |
| Fecha de inicio | `startDate` | fecha | Sí | Sin hora |
| Fecha de fin | `endDate` | fecha | Sí | Sin hora; fin pactado |
| Fecha de rescisión | `terminationDate` | fecha | No | Sin hora (R-ALQ-31) |
| Modo de precio | `priceMode` | `monthly` o `total` | Sí | R-EST-01 |
| Renta base | `baseRent` | importe en EUR | Sí | Mensual o precio total de la estancia (R-ALQ-33) |
| Fianza | `depositAmount` | importe en EUR | No | R-ALQ-34 |
| Suministros repercutidos | `passThroughServiceTypes` | lista de `ServiceType` | No | Vacía si no se repercute nada |
| Enlaces | `links` | lista de enlaces | No | PDF firmado (R-ENL-01) |
| Notas | `notes` | texto | No | Otros ocupantes, acuerdos, etc. |

## Reglas

Cada regla es una frase verificable. El código y los tests citan su ID.

### Propiedad y aislamiento

- **R-ALQ-01.** Todo inquilino y todo contrato de alquiler tiene un
  `owner_id` y solo uno (P2).
- **R-ALQ-02.** Al crear un inquilino o un contrato, `owner_id` es el usuario
  de la sesión; el valor que llegue en la petición se ignora. `owner_id` no
  cambia después.
- **R-ALQ-03.** Toda lectura, listado, modificación o borrado de inquilinos y
  contratos filtra por `owner_id` igual al usuario de la sesión (ADR-0002).
- **R-ALQ-04.** Un inquilino o contrato de otro usuario se trata como
  inexistente: la operación falla igual que con un `id` que no existe.
- **R-ALQ-05.** El `propertyId` y cada `tenantIds` de un contrato pertenecen
  al mismo `owner_id` que el contrato; si no, se rechaza como en R-ALQ-04.

### Datos comunes

- **R-ALQ-06.** Los campos de texto se tratan con el criterio de inmueble:
  sin espacios al principio ni al final, y un campo opcional vacío o con solo
  espacios se guarda sin valor (R-INM-07 y R-INM-08).
- **R-ALQ-07.** `links` del inquilino (antes `idDocumentUrl`) y del contrato
  (antes `signedContractUrl`): de 0 a 10 enlaces con nombre, R-ENL-01 a 06.
- **R-ALQ-08.** La app no descarga ni comprueba el contenido de esas URL; un
  enlace roto no es un error de validación (ADR-0005).

### Inquilino

- **R-ALQ-09.** `name` es obligatorio y no puede quedar vacío ni con solo
  espacios en blanco.
- **R-ALQ-10.** Un mismo inquilino puede ser titular de varios contratos, en
  el mismo o en distintos inmuebles del usuario.
- **R-ALQ-24.** El documento es opcional. `idType` vale `dni`, `nie`,
  `passport` u `other`; `idType` e `idNumber` van los dos o ninguno.
- **R-ALQ-25.** Con `dni` o `nie`, `idNumber` se guarda en mayúsculas y sin
  espacios ni guiones. Un DNI son 8 dígitos y una letra; un NIE, `X`, `Y` o
  `Z`, 7 dígitos y una letra. La letra es la de control: la posición del
  número módulo 23 en `TRWAGMYFPDXBNJZSQVHLCKE`, con `X`=0, `Y`=1 y `Z`=2 en
  el NIE. Si no cumple, se rechaza.
- **R-ALQ-26.** Con `passport` u `other`, `idNumber` es texto libre.
- **R-ALQ-27.** `phone` y `email` siguen el formato de los contactos:
  teléfono como R-CON-22 y email como R-CON-09, guardado en minúsculas
  (R-CON-10).
- **R-ALQ-28.** Un inquilino titular de algún contrato de alquiler o de
  servicio (R-SRV-25) no se borra: se archiva (`archivedAt`). Sin contratos
  se puede borrar.
- **R-ALQ-29.** Un inquilino archivado conserva sus contratos, no se puede
  elegir como titular de un contrato nuevo (de alquiler o de servicio) y se
  puede desarchivar.

### Contrato de alquiler

- **R-ALQ-11.** `endDate` es obligatoria y posterior a `startDate`; si es
  igual o anterior, se rechaza.
- **R-ALQ-12.** `baseRent` es un importe en EUR (P8) mayor que 0.
- **R-ALQ-31.** `terminationDate`, si tiene valor, está entre `startDate` y
  `endDate`, ambas incluidas; `endDate` conserva el fin pactado. La fecha de
  fin efectiva es `terminationDate` si tiene valor y, si no, `endDate`.
- **R-ALQ-13.** Un contrato está vigente (`isActive`) si la fecha de hoy está
  entre `startDate` y su fecha de fin efectiva (R-ALQ-31), ambas incluidas.
- **R-ALQ-14.** Un contrato con `startDate` posterior a hoy no está vigente.
- **R-ALQ-30.** Una prórroga se registra editando `endDate`. Un contrato
  nuevo con el mismo inquilino es un `Lease` nuevo.
- **R-ALQ-32.** Un inmueble admite contratos con fechas solapadas (alquiler
  por habitaciones); los resúmenes suman todos.
- **R-ALQ-33.** `baseRent` es mensual si `priceMode` = `monthly`, y el precio
  total de la estancia si es `total` (R-EST-02). La actualización anual se
  hace editando `baseRent`; no es automática.
- **R-ALQ-34.** `depositAmount`, si tiene valor, es un importe en EUR mayor
  que 0 con 2 decimales como máximo.
- **R-ALQ-15.** No se puede crear un contrato en un inmueble archivado
  (R-INM-23).
- **R-ALQ-16.** Los contratos de un inmueble archivado están en solo lectura:
  no se modifican ni se borran mientras el inmueble siga archivado (R-INM-23).
- **R-ALQ-17.** Un contrato tiene uno o más inquilinos cotitulares
  (`tenantIds`), sin repetidos y en pie de igualdad; sin ninguno se rechaza.
- **R-ALQ-35.** Un contrato con al menos un movimiento enlazado (`leaseId`),
  cobros incluidos, no se puede borrar. Sin movimientos se puede borrar.

### Suministros

- **R-ALQ-18.** Quién paga directamente un suministro lo dice el titular
  (`holder`) del contrato de servicio del inmueble; el contrato de alquiler no
  lo repite.
- **R-ALQ-19.** `passThroughServiceTypes` lista los tipos de servicio
  (`ServiceType`) que se le repercuten al inquilino, sin repetidos. Un tipo se
  puede repercutir aunque el inmueble no tenga contrato de servicio de ese
  tipo.
- **R-ALQ-20.** Los importes repercutidos no se guardan en el contrato: van
  en las líneas del cobro (`RentCollectionLine`, Q1, R-MOV-35).

### Vencimiento y cuenta

- **R-ALQ-21.** En v1 el aviso de vencimiento de un contrato solo se muestra
  dentro de la app; no se envía email ni hay cron (ADR-0004).
- **R-ALQ-36.** La fecha del aviso de un contrato vigente es su fecha de fin
  efectiva (R-ALQ-31). La antelación es la del usuario (R-USR-46, R-USR-47).
- **R-ALQ-22.** Un contrato de un inmueble archivado no genera avisos
  (R-INM-25).
- **R-ALQ-23.** Cuando se elimina la cuenta de un usuario, se borran todos sus
  inquilinos y contratos de alquiler (R-INM-27, R-USR-25). Bloquear la cuenta
  no los borra ni los modifica.

## Casos límite

| Caso | Resultado | Regla |
|---|---|---|
| `name` = `"   "` | Se rechaza | R-ALQ-09 |
| `links[].url` = `"file:///C:/contrato.pdf"` | Se rechaza | R-ALQ-07 |
| La petición de alta trae otro `owner_id` | Se usa el de la sesión | R-ALQ-02 |
| Contrato con un `tenantIds` de otro usuario | Falla como "no existe" | R-ALQ-05 |
| El mismo inquilino en dos pisos del usuario | Se acepta | R-ALQ-10 |
| `idType` = `dni` sin `idNumber` | Se rechaza | R-ALQ-24 |
| DNI `"12345678-z"` | Se guarda `"12345678Z"` | R-ALQ-25 |
| DNI `"12345678A"` (letra mala) | Se rechaza | R-ALQ-25 |
| NIE `"x 1234567 l"` | Se guarda `"X1234567L"` | R-ALQ-25 |
| Pasaporte `"AB 123456"` | Se acepta tal cual | R-ALQ-26 |
| Borrar un inquilino con un contrato | Se rechaza; se puede archivar | R-ALQ-28 |
| Contrato nuevo con un inquilino archivado | Se rechaza | R-ALQ-29 |
| Contrato sin `endDate`, o con `endDate` igual a `startDate` | Se rechaza | R-ALQ-11 |
| `baseRent` = `0` o `-500` | Se rechaza | R-ALQ-12 |
| Hoy es `endDate` | El contrato está vigente | R-ALQ-13 |
| Rescindido ayer con `endDate` dentro de un año | No está vigente | R-ALQ-13, R-ALQ-31 |
| Contrato que empieza el mes que viene | No está vigente | R-ALQ-14 |
| Dos habitaciones del mismo piso con contratos solapados | Se aceptan | R-ALQ-32 |
| Crear contrato en un inmueble archivado | Se rechaza | R-ALQ-15 |
| Editar la renta de un contrato de un inmueble archivado | Se rechaza | R-ALQ-16 |
| Borrar un contrato con un cobro | Se rechaza | R-ALQ-35 |
| Luz a nombre del inquilino | No se repercute: la paga él | R-ALQ-18 |
| `passThroughServiceTypes` = `water`, `water` | Se rechaza | R-ALQ-19 |

## Permisos

| Acción | Dueño (`owner`) | Otro usuario | Admin (`admin`) |
|---|---|---|---|
| Crear inquilino | Sí, siempre a su nombre | No aplica | No, para otro usuario |
| Crear contrato | Sí, si el inmueble no está archivado (R-ALQ-15) | No | No |
| Ver y listar | Sí, solo los suyos | No | No ve contenido ajeno |
| Modificar | Sí; contratos, si el inmueble no está archivado (R-ALQ-16) | No | No |
| Borrar | Sí, según R-ALQ-28 y R-ALQ-35 | No | No |

- El admin no ve nombres, documentos ni importes de los inquilinos y
  contratos, y no puede suplantar a un usuario (ADR-0002).

## Referencias

- Glosario: `docs/producto/glosario.md`.
- Inmueble: `docs/dominio/inmueble.md` (R-INM-07 a R-INM-09, R-INM-23 a
  R-INM-25 y R-INM-27).
- Relacionados: `alquiler-estancias.md`, `contrato-servicio.md`, `contacto.md`, `movimiento.md` y
  `usuario.md` en `docs/dominio/`.
