# Contacto (`Contact`)

Estado: reglas de F1 (issues #4 y #50). Sale de la sección "Contacto de
interés" de `borrador-modelo.md`, de sus decisiones P2 y Q3, de ADR-0002, de
las reglas de archivado y borrado de `inmueble.md` y de las decisiones del
usuario (2026-11-10).

Un contacto es una persona o empresa de la agenda del usuario a la que acude
por sus pisos: butanero, técnico de caldera, fontanero, limpieza... La agenda
es común a todos los inmuebles del usuario: un contacto se vincula a uno o
varios inmuebles, y un inmueble a uno o varios contactos (Q3, relación N:M).

## Campos

### Contacto (`Contact`)

| Campo | Código | Tipo | Obligatorio | Nota |
|---|---|---|---|---|
| Identificador | `id` | identificador | Sí | Lo asigna el sistema |
| Propietario | `owner_id` | referencia a `user` | Sí | Usuario de la sesión al crear |
| Nombre | `name` | texto | Sí | Persona o empresa |
| Rol u oficio | `roleId` | referencia a `ContactRole` | No | Rol base o propio (R-CON-24) |
| Teléfono | `phone` | texto | Uno de los dos (R-CON-21) | Formato en R-CON-22 |
| Email | `email` | texto | Uno de los dos (R-CON-21) | Formato en R-CON-09 |
| Notas | `notes` | texto | No | Texto libre |

### Rol de contacto (`ContactRole`)

Funciona como las categorías (`docs/dominio/categoria.md`): hay una lista base
y el usuario puede añadir los suyos.

| Campo | Código | Tipo | Obligatorio | Nota |
|---|---|---|---|---|
| Identificador | `id` | identificador | Sí | Lo asigna el sistema |
| Propietario | `owner_id` | referencia a `user` | Solo en los propios | Vacío en los roles base |
| Código | `code` | texto | Solo en los base | Identificador fijo de la lista base |
| Nombre | `name` | texto | Sí | Lo que se muestra en la UI |
| Archivado | `archivedAt` | fecha y hora | No | Solo en los propios (R-CON-27) |

Lista base: fontanero (`plumber`), electricista (`electrician`),
administrador de fincas (`propertyManager`), gestoría (`agency`), seguro
(`insurance`) y otros (`other`).

### Vínculo contacto-inmueble (`PropertyContact`)

| Campo | Código | Tipo | Obligatorio | Nota |
|---|---|---|---|---|
| Contacto | `contactId` | referencia a `Contact` | Sí | |
| Inmueble | `propertyId` | referencia a `Property` | Sí | |
| Propietario | `owner_id` | referencia a `user` | Sí | El mismo que el del contacto y el del inmueble |

## Reglas

Cada regla es una frase verificable. El código y los tests citan su ID.

### Propiedad y aislamiento

- **R-CON-01.** Todo contacto tiene un `owner_id` y solo uno (P2: sin
  copropiedad en v1).
- **R-CON-02.** Al crear un contacto, `owner_id` es el usuario de la sesión;
  el valor que llegue en la petición se ignora.
- **R-CON-03.** `owner_id` no cambia después de crear el contacto.
- **R-CON-04.** Toda lectura, listado, modificación o borrado de un contacto,
  de un vínculo o de un rol propio filtra por `owner_id` igual al usuario de
  la sesión (ADR-0002).
- **R-CON-05.** Un contacto de otro usuario se trata como inexistente: la
  operación falla igual que con un `id` que no existe.

### Datos

- **R-CON-06.** `name` es obligatorio y no puede quedar vacío ni con solo
  espacios en blanco.
- **R-CON-07.** Los campos de texto se guardan sin espacios en blanco al
  principio ni al final.
- **R-CON-08.** Un campo opcional vacío o con solo espacios se guarda como
  vacío (sin valor).
- **R-CON-09.** `email`, si tiene valor, tiene la forma `parte-local@dominio`,
  con una sola `@`, sin espacios y con al menos un punto en el dominio; si
  no, se rechaza.
- **R-CON-10.** `email` se guarda en minúsculas.
- **R-CON-11.** La app no envía nada a `email` ni a `phone` del contacto; son
  datos de agenda.
- **R-CON-21.** Un contacto tiene al menos `phone` o `email`; sin ninguno de
  los dos se rechaza.
- **R-CON-22.** `phone`, si tiene valor, solo contiene dígitos, espacios y un
  `+` opcional al principio, y tiene entre 9 y 15 dígitos; si no, se rechaza.
- **R-CON-23.** Se admiten contactos repetidos: dos contactos del mismo
  usuario pueden tener el mismo `name`, `phone` o `email`.

### Roles

- **R-CON-24.** `roleId`, si tiene valor, apunta a un rol base o a un rol
  propio del usuario de la sesión; uno de otro usuario falla como inexistente.
- **R-CON-25.** Los roles base los ve todo usuario y nadie los crea, modifica
  ni borra.
- **R-CON-26.** El `name` de un rol propio es obligatorio, es único entre los
  roles propios del usuario sin distinguir mayúsculas y no coincide con el de
  ningún rol base. Se puede renombrar con la misma validación.
- **R-CON-27.** Un rol propio sin contactos se puede borrar. Uno con contactos
  no se borra, se archiva: deja de ofrecerse para asignar y los contactos que
  lo tienen lo conservan.

### Vínculos con inmuebles

- **R-CON-12.** Un vínculo une un contacto y un inmueble del mismo usuario. Si
  el contacto o el inmueble es de otro usuario, el vínculo se rechaza como si
  no existiera (R-CON-05, R-INM-05).
- **R-CON-13.** Entre un contacto y un inmueble hay como mucho un vínculo.
  Vincular de nuevo un par ya vinculado no crea un segundo vínculo.
- **R-CON-14.** Un contacto puede estar vinculado a varios inmuebles, y un
  inmueble a varios contactos (Q3).
- **R-CON-15.** Un contacto puede existir sin ningún vínculo: sigue en la
  agenda del usuario (R-INM-26).
- **R-CON-16.** Desvincular borra solo el vínculo; el contacto y el inmueble
  no cambian.
- **R-CON-17.** Archivar un inmueble no borra ni modifica sus vínculos
  (R-INM-13). Mientras el inmueble está archivado no se crean ni se quitan
  vínculos con él, salvo al borrar el contacto (R-CON-18); para cambiarlos,
  se desarchiva (R-INM-22).

### Borrado

- **R-CON-18.** Un contacto se puede borrar siempre, aunque esté vinculado a
  un inmueble archivado. Al borrarlo se borran sus vínculos, los contratos de
  servicio que lo enlazan quedan sin `contactId` y los inmuebles no cambian.
- **R-CON-19.** Al borrar un inmueble se borran sus vínculos y los contactos
  siguen en la agenda (R-INM-26).
- **R-CON-20.** Cuando se elimina la cuenta de un usuario, se borran todos sus
  contactos, roles propios y vínculos (R-USR-25). Bloquear la cuenta no los
  borra ni los modifica.

## Casos límite

| Caso | Resultado | Regla |
|---|---|---|
| `name` = `"   "` | Se rechaza | R-CON-06 |
| `name` = `"  Juan Fontanero  "` | Se guarda `"Juan Fontanero"` | R-CON-07 |
| Contacto solo con `name` | Se rechaza | R-CON-21 |
| `email` = `"Ana@Ejemplo.ES"` | Se guarda `"ana@ejemplo.es"` | R-CON-10 |
| `email` = `"ana@ejemplo"` o `"ana ejemplo@x.es"` | Se rechaza | R-CON-09 |
| `phone` = `"+34 600 123 456"` | Se acepta | R-CON-22 |
| `phone` = `"600-123-456"`, `"12345678"` o `"34+600123456"` | Se rechaza | R-CON-22 |
| Dos contactos con el mismo teléfono | Se aceptan | R-CON-23 |
| Rol propio `"Butanero"` | Se acepta | R-CON-26 |
| Rol propio `"fontanero"` o dos `"Butanero"` del mismo usuario | Se rechaza | R-CON-26 |
| Borrar un rol propio asignado a un contacto | Se archiva | R-CON-27 |
| La petición de alta trae otro `owner_id` | Se usa el de la sesión | R-CON-02 |
| Leer o borrar el `id` de un contacto de otro usuario | Falla como "no existe" | R-CON-04, R-CON-05 |
| Vincular un contacto propio a un inmueble de otro usuario | Falla como "no existe" | R-CON-12 |
| Vincular dos veces el mismo contacto al mismo inmueble | Queda un solo vínculo | R-CON-13 |
| Desvincular el único inmueble de un contacto | El contacto sigue en la agenda | R-CON-15, R-CON-16 |
| Borrar un contacto vinculado a dos inmuebles | Se borra con sus vínculos | R-CON-18 |
| Borrar un inmueble con contactos vinculados | Los contactos siguen | R-CON-19 |
| Vincular o desvincular un contacto de un inmueble archivado | Se rechaza | R-CON-17 |

## Permisos

| Acción | Dueño (`owner`) | Otro usuario | Admin (`admin`) |
|---|---|---|---|
| Crear contacto o rol propio | Sí, siempre a su nombre | No aplica | No, para otro usuario |
| Ver y listar contactos y roles propios | Sí, solo los suyos | No | No ve contenido ajeno |
| Modificar contacto o rol propio | Sí | No | No |
| Borrar contacto | Sí (R-CON-18) | No | No |
| Borrar o archivar rol propio | Sí (R-CON-27) | No | No |
| Vincular y desvincular | Sí, entre sus contactos y sus inmuebles no archivados | No | No |

- El admin no ve contactos ajenos ni puede suplantar a un usuario
  (ADR-0002).
- Un admin que use la app como usuario es el dueño de sus propios contactos y
  sigue estas mismas reglas.

## Referencias

- Glosario: `docs/producto/glosario.md`.
- Inmueble: `docs/dominio/inmueble.md` (R-INM-05, R-INM-13, R-INM-22,
  R-INM-26).
- Contrato de servicio: `docs/dominio/contrato-servicio.md` (R-SRV-24).
