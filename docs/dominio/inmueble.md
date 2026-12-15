# Inmueble (`Property`)

Estado: reglas de F1 (issues #2, #41 y #50). Sale de la sección "Inmueble"
de `borrador-modelo.md`, de sus decisiones P2 y Q2, de ADR-0002, de ADR-0005
y de las decisiones del usuario (2026-11-10).

Un inmueble es la ficha de un piso del usuario: dónde está, sus datos
registrales y notas libres. Cuelgan de él los contratos de servicio
(`ServiceContract`), los contratos de alquiler (`Lease`), los movimientos
(`Transaction`) y los vínculos con contactos (`Contact`).

## Campos

| Campo | Código | Tipo | Obligatorio | Nota |
|---|---|---|---|---|
| Identificador | `id` | identificador | Sí | Lo asigna el sistema |
| Propietario | `owner_id` | referencia a `user` | Sí | Usuario de la sesión al crear |
| Alias | `alias` | texto | Sí | Nombre corto para listados, p. ej. "Piso Centro" |
| Tipo de vía | `streetType` | texto | Sí | Uno de la lista cerrada de R-INM-28 o, con "Otro", el texto propio |
| Nombre de la vía | `streetName` | texto | Sí | |
| Número | `streetNumber` | texto | Sí | Texto: "12", "12 bis", "s/n" |
| Portal | `block` | texto | No | |
| Escalera | `staircase` | texto | No | |
| Piso (planta) | `floor` | texto | No | |
| Puerta | `door` | texto | No | Puerta o letra |
| Código postal | `postalCode` | texto | Sí | 5 dígitos |
| Municipio | `municipality` | texto | Sí | |
| Provincia | `province` | texto | Sí | |
| Dirección extra | `addressExtra` | texto | No | Texto libre para casos raros |
| Registro de la propiedad | `landRegistry` | texto | No | Registro y datos de la finca, texto libre |
| Enlaces | `links` | lista de enlaces | No | Escritura u otros (R-ENL-01) |
| Referencia catastral | `cadastralReference` | texto | No | 20 caracteres alfanuméricos (R-INM-19) |
| Notas | `notes` | texto | No | Texto libre |
| Archivado | `archivedAt` | fecha y hora | No | Vacío: activo. Con valor: archivado |

## Reglas

Cada regla es una frase verificable. El código y los tests citan su ID.

### Propiedad y aislamiento

- **R-INM-01.** Todo inmueble tiene un `owner_id` y solo uno (P2: sin
  copropiedad en v1).
- **R-INM-02.** Al crear un inmueble, `owner_id` es el usuario de la sesión;
  el valor que llegue en la petición se ignora.
- **R-INM-03.** `owner_id` no cambia después de crear el inmueble.
- **R-INM-04.** Toda lectura, listado, modificación, archivado o borrado de
  un inmueble filtra por `owner_id` igual al usuario de la sesión (ADR-0002).
- **R-INM-05.** Un inmueble de otro usuario se trata como inexistente: la
  operación falla igual que con un `id` que no existe.

### Datos

- **R-INM-06.** `alias`, `streetType`, `streetName`, `streetNumber`,
  `postalCode`, `municipality` y `province` son obligatorios y no pueden
  quedar vacíos ni con solo espacios en blanco.
- **R-INM-07.** Los campos de texto se guardan sin espacios en blanco al
  principio ni al final.
- **R-INM-08.** Un campo opcional vacío o con solo espacios se guarda como
  vacío (sin valor).
- **R-INM-09.** `links` (antes `deedUrl`): de 0 a 10 enlaces con nombre, con
  las reglas de R-ENL-01 a R-ENL-06. Un esquema distinto de `http` o `https`
  (`javascript:`, `data:`, `file:`) se rechaza.
- **R-INM-10.** La app no descarga ni comprueba el contenido de los enlaces; un
  enlace roto no es un error de validación (ADR-0005).
- **R-INM-17.** `postalCode` tiene exactamente 5 dígitos (0 a 9).
- **R-INM-18.** `streetNumber` es texto: admite valores como `12`, `12 bis` o
  `s/n`.
- **R-INM-19.** `cadastralReference`, si tiene valor, se guarda en mayúsculas y
  sin espacios, y después tiene exactamente 20 caracteres alfanuméricos
  (`A-Z` y `0-9`); si no, se rechaza.
- **R-INM-20.** `cadastralReference`, si tiene valor, es única entre los
  inmuebles del mismo usuario, archivados incluidos. Dos usuarios distintos
  pueden tener la misma.
- **R-INM-21.** La dirección no es única: un usuario puede tener varios
  inmuebles con los mismos campos de dirección.

### Archivado y borrado

- **R-INM-11.** Un inmueble está archivado si y solo si `archivedAt` tiene
  valor.
- **R-INM-12.** Al archivar, `archivedAt` toma la fecha y hora del momento de
  la operación.
- **R-INM-13.** Archivar no borra ni modifica los contratos de servicio,
  contratos de alquiler, movimientos ni vínculos con contactos del inmueble.
- **R-INM-22.** Un inmueble archivado se puede desarchivar; al hacerlo,
  `archivedAt` queda vacío.
- **R-INM-23.** Un inmueble archivado está en solo lectura: no admite cambios
  en sus campos, salvo desarchivar (R-INM-22), ni contratos de servicio,
  contratos de alquiler o movimientos nuevos. Sus contratos, movimientos y
  vínculos con contactos existentes tampoco se modifican (R-SRV-31, R-ALQ-16,
  R-MOV-14, R-CON-17); para corregirlos, se desarchiva.
- **R-INM-24.** Un inmueble con un contrato de alquiler vigente o futuro
  (`startDate` posterior a hoy) no se puede archivar.
- **R-INM-25.** Un inmueble archivado no genera avisos, pero sus datos siguen
  contando en los resúmenes históricos.
- **R-INM-14.** Un inmueble con al menos un contrato de servicio, un contrato
  de alquiler o un movimiento asociado no se puede borrar (decisión del
  usuario, 2026-11-10).
- **R-INM-15.** Un inmueble sin contratos de servicio, contratos de alquiler
  ni movimientos asociados se puede borrar, aunque tenga contactos vinculados.
- **R-INM-16.** Cuando se rechaza un borrado por R-INM-14, el mensaje indica
  que el inmueble tiene datos asociados y que se puede archivar.
- **R-INM-26.** Al borrar un inmueble se borran sus vínculos con contactos;
  los contactos siguen en la agenda del usuario.
- **R-INM-27.** Cuando se elimina la cuenta de un usuario, se borran todos
  sus inmuebles con sus contratos y movimientos; R-INM-14 no aplica.
  Bloquear la cuenta no borra ni modifica sus inmuebles. El detalle de
  cuentas está en `cuenta-datos.md` (R-USR-25).

- **R-INM-28.** `streetType` es uno de la lista cerrada de tipos de vía
  habituales en España (calle, avenida, plaza, paseo, camino, ronda,
  travesía, glorieta, carretera, urbanización, polígono y otros del INE y
  Catastro, en `src/domain/street-type.ts`) o "Otro". Con "Otro", el
  formulario pide un texto obligatorio (sin espacios en los extremos, R-INM-07)
  y ese texto es lo que se guarda. Un valor fuera de la lista sin "Otro" se
  rechaza. Los inmuebles guardados antes de la lista cerrada con un tipo que no
  está en ella no cambian en la base: la edición los muestra como "Otro" con su
  texto.

## Casos límite

| Caso | Resultado | Regla |
|---|---|---|
| `streetName` = `"   "` | Se rechaza | R-INM-06 |
| `alias` = `"  Piso Centro  "` | Se guarda `"Piso Centro"` | R-INM-07 |
| `postalCode` = `"2800"` o `"28A01"` | Se rechaza | R-INM-17 |
| `streetNumber` = `"s/n"` | Se acepta | R-INM-18 |
| `streetType` = `"Cale"` | Se rechaza | R-INM-28 |
| `streetType` = `"Otro"` sin texto, o con `"   "` | Se rechaza | R-INM-28 |
| `streetType` = `"Otro"` con `"Corrala"` | Se guarda `"Corrala"` | R-INM-28 |
| `cadastralReference` = `"9872023 vh5797s 0001 wx"` | Se guarda `"9872023VH5797S0001WX"` | R-INM-19 |
| `cadastralReference` con 19 caracteres o con `-` | Se rechaza | R-INM-19 |
| Dos inmuebles del mismo usuario con igual `cadastralReference` | Se rechaza el segundo | R-INM-20 |
| Dos inmuebles del mismo usuario con igual dirección | Se aceptan | R-INM-21 |
| `notes` = `"  "` | Se guarda vacío | R-INM-08 |
| `links[].url` = `"javascript:alert(1)"` | Se rechaza | R-INM-09 |
| `links[].url` = `"drive.google.com/x"` (sin esquema) | Se rechaza | R-INM-09 |
| `links[].url` válida pero el fichero ya no existe | Se acepta | R-INM-10 |
| La petición de alta trae otro `owner_id` | Se usa el de la sesión | R-INM-02 |
| Editar con `owner_id` distinto | No cambia el dueño | R-INM-03 |
| Leer o borrar el `id` de un inmueble de otro usuario | Falla como "no existe" | R-INM-04, R-INM-05 |
| Borrar un inmueble con un contrato de servicio dado de baja | Se rechaza: sigue asociado | R-INM-14 |
| Borrar un inmueble con un solo movimiento | Se rechaza | R-INM-14 |
| Borrar un inmueble recién creado sin nada asociado | Se borra | R-INM-15 |
| Archivar un inmueble con contrato de alquiler vigente | Se rechaza | R-INM-24 |
| Archivar un inmueble con un contrato que empieza el mes que viene | Se rechaza | R-INM-24 |
| Editar un gasto de un inmueble archivado | Se rechaza | R-INM-23 |
| Añadir un movimiento a un inmueble archivado | Se rechaza | R-INM-23 |
| Desarchivar y añadir un movimiento | Se acepta | R-INM-22 |
| Borrar un inmueble que solo tiene contactos vinculados | Se borra; los contactos siguen | R-INM-15, R-INM-26 |
| El admin elimina una cuenta con inmuebles con movimientos | Se borra todo | R-INM-27 |

## Permisos

| Acción | Dueño (`owner`) | Otro usuario | Admin (`admin`) |
|---|---|---|---|
| Crear | Sí, siempre a su nombre | No aplica | No, para otro usuario |
| Ver y listar | Sí, solo los suyos | No | No ve contenido ajeno |
| Modificar | Sí, si no está archivado (R-INM-23) | No | No |
| Archivar y desarchivar | Sí | No | No |
| Borrar | Sí, si cumple R-INM-15 | No | No |

- El admin solo ve el número de pisos de cada usuario en el panel `/admin`,
  nunca su contenido, y no puede suplantar a un usuario (ADR-0002).
- Un admin que use la app como usuario es el dueño de sus propios inmuebles y
  sigue estas mismas reglas.
- El admin puede eliminar o bloquear la cuenta completa desde `/admin`; el
  efecto sobre los inmuebles es R-INM-27.

## Referencias

- Glosario: `docs/producto/glosario.md`.
- Entidades relacionadas, cada una con su fichero cuando exista:
  `ServiceContract`, `Lease`, `Transaction` y `Contact`.
