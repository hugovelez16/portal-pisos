# Alquiler: inquilino (`Tenant`) y contrato de alquiler (`Lease`)

Estado: reglas de F1 (issue #5). Sale de las secciones "Inquilino" y "Contrato
de alquiler" de `borrador-modelo.md`, de sus decisiones Q1, Q2, P2, P7 y P8,
de ADR-0002, ADR-0004 y ADR-0005, y de las reglas de `inmueble.md`. Lo que
sigue sin decidir está en `docs/preguntas-abiertas.md` (P-ALQ-1 a P-ALQ-9),
se marca como "Pendiente" y no tiene ID de regla.

Un inquilino es una persona de la agenda de inquilinos del usuario. Un
contrato de alquiler une un inmueble (`Property`) con su inquilino titular,
durante unas fechas y por una renta base. Los cobros (`RentCollection`) y los
movimientos (`Transaction`) pueden referirse a un contrato de alquiler; sus
reglas van en sus ficheros.

## Campos

Los campos salen del borrador. La columna "Obligatorio" marca como "Sí" solo
lo imprescindible para identificar al inquilino y el contrato; el resto de la
obligatoriedad está pendiente (P-ALQ-2 y P-ALQ-3).

### Inquilino (`Tenant`)

| Campo | Código | Tipo | Obligatorio | Nota |
|---|---|---|---|---|
| Identificador | `id` | identificador | Sí | Lo asigna el sistema |
| Propietario | `owner_id` | referencia a `user` | Sí | Usuario de la sesión al crear |
| Nombre | `name` | texto | Sí | Nombre y apellidos |
| DNI o NIE | `idNumber` | texto | Pendiente P-ALQ-3 | Formato: P-ALQ-3 |
| Teléfono | `phone` | texto | No | Texto libre |
| Email | `email` | email | No | Formato: P-ALQ-8 |
| Documento de identidad | `idDocumentUrl` | URL | No | Enlace al DNI o NIE (ADR-0005) |
| Notas | `notes` | texto | No | Texto libre |

### Contrato de alquiler (`Lease`)

| Campo | Código | Tipo | Obligatorio | Nota |
|---|---|---|---|---|
| Identificador | `id` | identificador | Sí | Lo asigna el sistema |
| Propietario | `owner_id` | referencia a `user` | Sí | Usuario de la sesión al crear |
| Inmueble | `propertyId` | referencia a `Property` | Sí | |
| Inquilino titular | `tenantId` | referencia a `Tenant` | Sí | Uno solo, aunque vivan más personas |
| Fecha de inicio | `startDate` | fecha | Sí | Sin hora |
| Fecha de fin | `endDate` | fecha | Pendiente P-ALQ-2 | Sin hora |
| Renta base | `baseRent` | importe en EUR | Sí | Periodicidad: P-ALQ-7 |
| Suministros repercutidos | `passThroughServiceTypes` | lista de `ServiceType` | No | Vacía si no se repercute nada |
| Contrato firmado | `signedContractUrl` | URL | No | Enlace al PDF firmado (ADR-0005) |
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
- **R-ALQ-05.** El `propertyId` y el `tenantId` de un contrato pertenecen al
  mismo `owner_id` que el contrato; si no, se rechaza como en R-ALQ-04.

### Datos comunes

- **R-ALQ-06.** Los campos de texto se tratan con el criterio de inmueble:
  sin espacios al principio ni al final, y un campo opcional vacío o con solo
  espacios se guarda sin valor (R-INM-07 y R-INM-08).
- **R-ALQ-07.** `idDocumentUrl` y `signedContractUrl`, si tienen valor, son
  URL absolutas con esquema `http` o `https`; cualquier otro esquema se
  rechaza. Es el criterio de validación de enlaces ya fijado en R-INM-09
  (ADR-0005 deja la validación a F1).
- **R-ALQ-08.** La app no descarga ni comprueba el contenido de esas URL; un
  enlace roto no es un error de validación (ADR-0005).

### Inquilino

- **R-ALQ-09.** `name` es obligatorio y no puede quedar vacío ni con solo
  espacios en blanco.
- **R-ALQ-10.** Un mismo inquilino puede ser titular de varios contratos, en
  el mismo o en distintos inmuebles del usuario.

### Contrato de alquiler

- **R-ALQ-11.** Si `endDate` tiene valor, es posterior a `startDate`; si es
  igual o anterior, se rechaza.
- **R-ALQ-12.** `baseRent` es un importe en EUR (P8) mayor que 0.
- **R-ALQ-13.** Un contrato con `endDate` está vigente (`isActive`) si la
  fecha de hoy está entre `startDate` y `endDate`, ambas incluidas.
- **R-ALQ-14.** Un contrato con `startDate` posterior a hoy no está vigente.
- **R-ALQ-15.** No se puede crear un contrato en un inmueble archivado
  (R-INM-23).
- **R-ALQ-16.** Los contratos de un inmueble archivado están en solo lectura:
  no se modifican ni se borran mientras el inmueble siga archivado (R-INM-23).
- **R-ALQ-17.** Un contrato tiene un único inquilino titular (`tenantId`)
  (borrador: "inquilino titular, normalmente uno").

### Suministros

- **R-ALQ-18.** Quién paga directamente un suministro lo dice el titular
  (`holder`) del contrato de servicio del inmueble ("es la regla que decide
  quién paga", borrador); el contrato de alquiler no lo repite.
- **R-ALQ-19.** `passThroughServiceTypes` lista los tipos de servicio
  (`ServiceType`) que se le repercuten al inquilino (glosario: "cobrar al
  inquilino un suministro que paga el propietario").
- **R-ALQ-20.** Los importes repercutidos no se guardan en el contrato: van
  en las líneas del cobro (`RentCollectionLine`, Q1).

### Vencimiento y cuenta

- **R-ALQ-21.** En v1 el aviso de vencimiento de un contrato solo se muestra
  dentro de la app; no se envía email ni hay cron (ADR-0004).
- **R-ALQ-22.** Un contrato de un inmueble archivado no genera avisos
  (R-INM-25).
- **R-ALQ-23.** Cuando el admin elimina la cuenta de un usuario, se borran
  todos sus inquilinos y contratos de alquiler (R-INM-27). Bloquear la cuenta
  no los borra ni los modifica.

### Pendiente sin regla

- P-ALQ-1: si un inmueble admite dos contratos con fechas solapadas.
- P-ALQ-2: si `endDate` es obligatoria, qué significa un contrato sin ella y
  cómo se registra la prórroga.
- P-ALQ-3: obligatoriedad, formato y normalización de `idNumber`.
- P-ALQ-4: si se puede borrar un inquilino con contratos, o un contrato con
  cobros o movimientos.
- P-ALQ-5: plazo de antelación del aviso de vencimiento.
- P-ALQ-6: cómo se registra una rescisión anticipada.
- P-ALQ-7: periodicidad de la renta, fianza y actualización de la renta.
- P-ALQ-8: validación y normalización de `email`.
- P-ALQ-9: si un tipo se puede repercutir sin contrato de servicio de ese
  tipo a nombre del propietario, y si la lista admite repetidos.

## Casos límite

| Caso | Resultado | Regla |
|---|---|---|
| `name` = `"   "` | Se rechaza | R-ALQ-09 |
| `notes` = `"  "` | Se guarda vacío | R-ALQ-06 |
| `signedContractUrl` = `"file:///C:/contrato.pdf"` | Se rechaza | R-ALQ-07 |
| `idDocumentUrl` = `"javascript:alert(1)"` | Se rechaza | R-ALQ-07 |
| `idDocumentUrl` válida pero el fichero ya no existe | Se acepta | R-ALQ-08 |
| La petición de alta trae otro `owner_id` | Se usa el de la sesión | R-ALQ-02 |
| Contrato con `tenantId` de otro usuario | Falla como "no existe" | R-ALQ-05 |
| `endDate` igual a `startDate` | Se rechaza | R-ALQ-11 |
| `baseRent` = `0` o `-500` | Se rechaza | R-ALQ-12 |
| Hoy es `endDate` | El contrato está vigente | R-ALQ-13 |
| Contrato que empieza el mes que viene | No está vigente | R-ALQ-14 |
| Crear contrato en un inmueble archivado | Se rechaza | R-ALQ-15 |
| Editar la renta de un contrato de un inmueble archivado | Se rechaza | R-ALQ-16 |
| Luz a nombre del inquilino | No se repercute: la paga él | R-ALQ-18 |
| El mismo inquilino en dos pisos del usuario | Se acepta | R-ALQ-10 |
| Contrato vigente en un inmueble archivado | No puede darse: no se archiva | R-INM-24 |

## Permisos

| Acción | Dueño (`owner`) | Otro usuario | Admin (`admin`) |
|---|---|---|---|
| Crear inquilino | Sí, siempre a su nombre | No aplica | No, para otro usuario |
| Crear contrato | Sí, si el inmueble no está archivado (R-ALQ-15) | No | No |
| Ver y listar | Sí, solo los suyos | No | No ve contenido ajeno |
| Modificar | Sí; contratos, si el inmueble no está archivado (R-ALQ-16) | No | No |
| Borrar | Pendiente P-ALQ-4 | No | No |

- El admin no ve nombres, DNI ni importes de los inquilinos y contratos, y no
  puede suplantar a un usuario (ADR-0002).
- Un admin que use la app como usuario es dueño de sus propios inquilinos y
  contratos y sigue estas mismas reglas.

## Referencias

- Glosario: `docs/producto/glosario.md`.
- Inmueble: `docs/dominio/inmueble.md` (R-INM-07 a R-INM-09, R-INM-23 a
  R-INM-25 y R-INM-27).
- Entidades relacionadas, cada una con su fichero cuando exista:
  `ServiceContract`, `Transaction`, `RentCollection` y `RentCollectionLine`.
