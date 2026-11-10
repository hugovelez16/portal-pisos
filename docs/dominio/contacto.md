# Contacto (`Contact`)

Estado: reglas de F1 (issue #4). Sale de la sección "Contacto de interés" de
`borrador-modelo.md`, de sus decisiones P2 y Q3, de ADR-0002 y de las reglas
de archivado y borrado de `inmueble.md`. Las dudas sin decidir están en
`docs/preguntas-abiertas.md` (P-CON-1 a P-CON-5).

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
| Rol u oficio | `role` | texto | No | Butanero, fontanero, limpieza... (P-CON-2) |
| Teléfono | `phone` | texto | No | Formato pendiente (P-CON-3) |
| Email | `email` | texto | No | |
| Notas | `notes` | texto | No | Texto libre |

Que `phone` y `email` sean opcionales queda pendiente de P-CON-1.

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
- **R-CON-04.** Toda lectura, listado, modificación o borrado de un contacto
  o de un vínculo filtra por `owner_id` igual al usuario de la sesión
  (ADR-0002).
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
  (R-INM-13). Si se pueden crear o quitar vínculos de un inmueble archivado
  queda pendiente de P-CON-4.

### Borrado

- **R-CON-18.** Un contacto se puede borrar siempre; al borrarlo se borran
  sus vínculos y los inmuebles no cambian.
- **R-CON-19.** Al borrar un inmueble se borran sus vínculos y los contactos
  siguen en la agenda (R-INM-26).
- **R-CON-20.** Cuando el admin elimina la cuenta de un usuario, se borran
  todos sus contactos y vínculos. Bloquear la cuenta no los borra ni los
  modifica. El detalle de cuentas va en la #7.

## Casos límite

| Caso | Resultado | Regla |
|---|---|---|
| `name` = `"   "` | Se rechaza | R-CON-06 |
| `name` = `"  Juan Fontanero  "` | Se guarda `"Juan Fontanero"` | R-CON-07 |
| `notes` = `"  "` | Se guarda vacío | R-CON-08 |
| Contacto solo con `name` | Se acepta mientras P-CON-1 siga abierta | R-CON-06 |
| `email` = `"Ana@Ejemplo.ES"` | Se guarda `"ana@ejemplo.es"` | R-CON-10 |
| `email` = `"ana@ejemplo"` o `"ana ejemplo@x.es"` | Se rechaza | R-CON-09 |
| La petición de alta trae otro `owner_id` | Se usa el de la sesión | R-CON-02 |
| Editar con `owner_id` distinto | No cambia el dueño | R-CON-03 |
| Leer o borrar el `id` de un contacto de otro usuario | Falla como "no existe" | R-CON-04, R-CON-05 |
| Vincular un contacto propio a un inmueble de otro usuario | Falla como "no existe" | R-CON-12 |
| Vincular dos veces el mismo contacto al mismo inmueble | Queda un solo vínculo | R-CON-13 |
| Un fontanero vinculado a tres inmuebles | Se acepta | R-CON-14 |
| Desvincular el único inmueble de un contacto | El contacto sigue en la agenda | R-CON-15, R-CON-16 |
| Borrar un contacto vinculado a dos inmuebles | Se borra con sus vínculos | R-CON-18 |
| Borrar un inmueble con contactos vinculados | Los contactos siguen | R-CON-19 |
| Archivar un inmueble con contactos vinculados | Los vínculos siguen | R-CON-17 |

## Permisos

| Acción | Dueño (`owner`) | Otro usuario | Admin (`admin`) |
|---|---|---|---|
| Crear contacto | Sí, siempre a su nombre | No aplica | No, para otro usuario |
| Ver y listar contactos | Sí, solo los suyos | No | No ve contenido ajeno |
| Modificar contacto | Sí | No | No |
| Borrar contacto | Sí (R-CON-18) | No | No |
| Vincular y desvincular | Sí, solo entre sus contactos y sus inmuebles | No | No |

- El admin no ve contactos ajenos ni puede suplantar a un usuario
  (ADR-0002).
- Un admin que use la app como usuario es el dueño de sus propios contactos y
  sigue estas mismas reglas.
- El admin puede eliminar o bloquear la cuenta completa desde `/admin`; el
  efecto sobre los contactos es R-CON-20.

## Referencias

- Glosario: `docs/producto/glosario.md`.
- Inmueble: `docs/dominio/inmueble.md` (R-INM-05, R-INM-13, R-INM-26).
- Preguntas pendientes: `docs/preguntas-abiertas.md` (P-CON-1 a P-CON-5).
