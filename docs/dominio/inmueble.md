# Inmueble (`Property`)

Estado: reglas de F1 (issue #2). Sale de la sección "Inmueble" de
`borrador-modelo.md`, de sus decisiones P2 y Q2, de ADR-0002 y de ADR-0005.
Lo que sigue sin decidir está en `docs/preguntas-abiertas.md` (P-INM-1 a
P-INM-6) y aquí solo se cita.

Un inmueble es la ficha de un piso del usuario: dónde está, sus datos
registrales y notas libres. Cuelgan de él los contratos de servicio
(`ServiceContract`), los contratos de alquiler (`Lease`), los movimientos
(`Transaction`) y los vínculos con contactos (`Contact`).

## Campos

| Campo | Código | Tipo | Obligatorio | Nota |
|---|---|---|---|---|
| Identificador | `id` | identificador | Sí | Lo asigna el sistema |
| Propietario | `owner_id` | referencia a `user` | Sí | Usuario de la sesión al crear |
| Dirección | `address` | texto | Sí | Estructura pendiente (P-INM-1) |
| Registro de la propiedad | `landRegistry` | texto | No | Registro y datos de la finca, texto libre |
| Escritura | `deedUrl` | URL | No | Enlace al documento (ADR-0005) |
| Referencia catastral | `cadastralReference` | texto | No | Formato pendiente (P-INM-4) |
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

- **R-INM-06.** `address` es obligatoria y no puede quedar vacía ni con solo
  espacios en blanco.
- **R-INM-07.** Los campos de texto se guardan sin espacios en blanco al
  principio ni al final.
- **R-INM-08.** Un campo opcional vacío o con solo espacios se guarda como
  vacío (sin valor).
- **R-INM-09.** `deedUrl`, si tiene valor, es una URL absoluta con esquema
  `http` o `https`. Cualquier otro esquema (por ejemplo `javascript:`,
  `data:` o `file:`) se rechaza.
- **R-INM-10.** La app no descarga ni comprueba el contenido de `deedUrl`; un
  enlace roto no es un error de validación (ADR-0005).

### Archivado y borrado

- **R-INM-11.** Un inmueble está archivado si y solo si `archivedAt` tiene
  valor.
- **R-INM-12.** Al archivar, `archivedAt` toma la fecha y hora del momento de
  la operación.
- **R-INM-13.** Archivar no borra ni modifica los contratos de servicio,
  contratos de alquiler, movimientos ni vínculos con contactos del inmueble.
- **R-INM-14.** Un inmueble con al menos un contrato de servicio, un contrato
  de alquiler o un movimiento asociado no se puede borrar (decisión del
  usuario, 2026-11-10).
- **R-INM-15.** Un inmueble sin contratos de servicio, contratos de alquiler
  ni movimientos asociados se puede borrar.
- **R-INM-16.** Cuando se rechaza un borrado por R-INM-14, el mensaje indica
  que el inmueble tiene datos asociados y que se puede archivar.

## Casos límite

| Caso | Resultado | Regla |
|---|---|---|
| `address` = `"   "` | Se rechaza | R-INM-06 |
| `address` = `"  Calle Mayor 1  "` | Se guarda `"Calle Mayor 1"` | R-INM-07 |
| `notes` = `"  "` | Se guarda vacío | R-INM-08 |
| `deedUrl` = `"javascript:alert(1)"` | Se rechaza | R-INM-09 |
| `deedUrl` = `"drive.google.com/x"` (sin esquema) | Se rechaza | R-INM-09 |
| `deedUrl` válida pero el fichero ya no existe | Se acepta | R-INM-10 |
| La petición de alta trae otro `owner_id` | Se usa el de la sesión | R-INM-02 |
| Editar con `owner_id` distinto | No cambia el dueño | R-INM-03 |
| Leer o borrar el `id` de un inmueble de otro usuario | Falla como "no existe" | R-INM-04, R-INM-05 |
| Borrar un inmueble con un contrato de servicio dado de baja | Se rechaza: sigue asociado | R-INM-14 |
| Borrar un inmueble con un solo movimiento | Se rechaza | R-INM-14 |
| Borrar un inmueble recién creado sin nada asociado | Se borra | R-INM-15 |
| Archivar un inmueble con contrato de alquiler vigente | Pendiente | P-INM-3 |
| Borrar un inmueble que solo tiene contactos vinculados | Pendiente | P-INM-5 |
| Dos inmuebles del mismo usuario con igual dirección o referencia catastral | Pendiente | P-INM-2 |

## Permisos

| Acción | Dueño (`owner`) | Otro usuario | Admin (`admin`) |
|---|---|---|---|
| Crear | Sí, siempre a su nombre | No aplica | No, para otro usuario |
| Ver y listar | Sí, solo los suyos | No | No ve contenido ajeno |
| Modificar | Sí | No | No |
| Archivar | Sí | No | No |
| Borrar | Sí, si cumple R-INM-15 | No | No |

- El admin solo ve el número de pisos de cada usuario en el panel `/admin`,
  nunca su contenido, y no puede suplantar a un usuario (ADR-0002).
- Un admin que use la app como usuario es el dueño de sus propios inmuebles y
  sigue estas mismas reglas.
- El borrado de la cuenta completa desde `/admin` y su efecto sobre los
  inmuebles está pendiente (P-INM-6).

## Referencias

- Glosario: `docs/producto/glosario.md`.
- Entidades relacionadas, cada una con su fichero cuando exista:
  `ServiceContract`, `Lease`, `Transaction` y `Contact`.
