# Contrato de servicio (`ServiceContract`)

Estado: reglas de F1 (issues #3 y #50). Sale de la sección "Contrato de
servicio" de `borrador-modelo.md`, de sus decisiones Q2, Q4, P7 y P8, de
ADR-0002, ADR-0004 y ADR-0005, de las reglas de archivado de `inmueble.md` y
de las decisiones del usuario (2026-11-10).

Un contrato de servicio es todo lo que un inmueble tiene con un proveedor y,
normalmente, un número de contrato o póliza: agua, luz, gas, TV, internet,
seguro, comunidad u otro. El campo `serviceType` dice qué es. El titular
(`holder`) dice a nombre de quién está y, por tanto, quién lo paga.

## Campos

| Campo | Código | Tipo | Obligatorio | Nota |
|---|---|---|---|---|
| Identificador | `id` | identificador | Sí | Lo asigna el sistema |
| Propietario | `owner_id` | referencia a `user` | Sí | Usuario de la sesión al crear |
| Inmueble | `propertyId` | referencia a `Property` | Sí | Fijo al crear (R-SRV-29) |
| Tipo de servicio | `serviceType` | `ServiceType` | Sí | Valores en R-SRV-07 |
| Proveedor | `provider` | texto | Sí | Compañía, aseguradora, administrador de fincas... |
| Número de contrato o póliza | `contractNumber` | texto | No | |
| Titular | `holder` | enumerado | Sí | `owner`, `tenant` u `other` (R-SRV-08) |
| Inquilino titular | `tenantId` | referencia a `Tenant` | Si `holder` = `tenant` | R-SRV-25 |
| Nombre del titular | `holderName` | texto | Si `holder` = `other` | R-SRV-26 |
| Contacto | `contactId` | referencia a `Contact` | No | Contacto de la agenda (R-SRV-24) |
| Importe de referencia | `referenceAmount` | importe en EUR | No | Formato en R-SRV-11 |
| Periodicidad | `periodicity` | enumerado | No | Valores en R-SRV-12 |
| Fecha de alta | `startDate` | fecha | No | |
| Fecha de baja | `endDate` | fecha | No | Vacía: sin baja |
| Fecha de renovación | `renewalDate` | fecha | No | Dispara el aviso (R-SRV-34) |
| Documento | `documentUrl` | URL | No | Enlace al contrato o póliza (ADR-0005) |
| Notas | `notes` | texto | No | Datos extra, texto libre |

## Reglas

Cada regla es una frase verificable. El código y los tests citan su ID.

### Propiedad y aislamiento

- **R-SRV-01.** Todo contrato de servicio tiene un `owner_id` y solo uno.
- **R-SRV-02.** Al crear un contrato de servicio, `owner_id` es el usuario de
  la sesión; el valor que llegue en la petición se ignora.
- **R-SRV-03.** `owner_id` no cambia después de crear el contrato.
- **R-SRV-04.** Toda lectura, listado, modificación, baja o borrado de un
  contrato de servicio filtra por `owner_id` igual al usuario de la sesión
  (ADR-0002).
- **R-SRV-05.** Un contrato de servicio de otro usuario se trata como
  inexistente: la operación falla igual que con un `id` que no existe.
- **R-SRV-06.** `propertyId` apunta a un inmueble del mismo `owner_id`. Un
  `propertyId` de otro usuario falla igual que uno que no existe (R-INM-05).

### Datos

- **R-SRV-07.** `serviceType` es uno de: `water` (agua), `electricity` (luz),
  `gas` (gas), `tv` (TV), `internet` (internet), `insurance` (seguro),
  `community` (comunidad) u `other` (otro). Cualquier otro valor se rechaza.
- **R-SRV-08.** `holder` es uno de: `owner` (el propietario), `tenant` (el
  inquilino) u `other` (otra persona). Cualquier otro valor se rechaza.
- **R-SRV-09.** Los campos de texto se guardan sin espacios en blanco al
  principio ni al final; un campo opcional vacío o con solo espacios se guarda
  como vacío (sin valor).
- **R-SRV-10.** Retirada: el contacto ya no se guarda en campos propios, es un
  vínculo a `Contact` (R-SRV-24).
- **R-SRV-11.** `referenceAmount`, si tiene valor, es mayor que 0, tiene como
  mucho 2 decimales y está en EUR (P8).
- **R-SRV-12.** `periodicity`, si tiene valor, es uno de: `monthly`
  (mensual), `bimonthly` (bimestral), `quarterly` (trimestral), `semiannual`
  (semestral) o `annual` (anual).
- **R-SRV-13.** `documentUrl`, si tiene valor, es una URL absoluta con esquema
  `http` o `https`; cualquier otro esquema se rechaza. La app no descarga ni
  comprueba su contenido (ADR-0005, mismo criterio que R-INM-09 y R-INM-10).
- **R-SRV-14.** `referenceAmount` es informativo: no crea movimientos
  (`Transaction`) ni se suma en los resúmenes. Con `periodicity`, puede
  prellenar una plantilla recurrente (R-REC-27, P3b).
- **R-SRV-23.** `provider` es obligatorio y no puede quedar vacío ni con solo
  espacios en blanco.
- **R-SRV-24.** `contactId`, si tiene valor, apunta a un contacto del mismo
  `owner_id`; uno de otro usuario falla igual que uno que no existe (R-CON-05).
- **R-SRV-25.** Si `holder` es `tenant`, `tenantId` es obligatorio y apunta a
  un inquilino del mismo `owner_id`; con otro `holder`, `tenantId` va vacío.
  En un contrato nuevo, el inquilino no puede estar archivado (R-ALQ-29).
- **R-SRV-26.** Si `holder` es `other`, `holderName` es obligatorio y no puede
  quedar vacío; con otro `holder`, `holderName` va vacío.
- **R-SRV-27.** `referenceAmount` y `periodicity` son independientes: cada uno
  puede tener valor sin el otro.
- **R-SRV-28.** Un inmueble puede tener a la vez varios contratos vigentes del
  mismo `serviceType`, sin límite.

### Edición, vigencia, baja e histórico (Q4)

- **R-SRV-15.** Si `startDate` y `endDate` tienen valor, `endDate` es igual o
  posterior a `startDate`.
- **R-SRV-16.** Un contrato está vigente si no tiene `endDate` o si su
  `endDate` es hoy o posterior; si no, está dado de baja.
- **R-SRV-17.** Dar de baja un contrato es poner su `endDate`. La baja no
  borra el contrato ni modifica los movimientos enlazados a él.
- **R-SRV-18.** Para un cambio real de compañía o de titular, el contrato
  vigente se da de baja con `endDate` y se crea un contrato nuevo (Q4). Los
  movimientos anteriores siguen enlazados al contrato antiguo.
- **R-SRV-29.** `propertyId` no cambia después de crear el contrato.
- **R-SRV-30.** `provider` y `holder` (con su `tenantId` o `holderName`) se
  pueden editar en un contrato existente para corregir un error; la edición no
  modifica los movimientos enlazados.
- **R-SRV-19.** Un contrato dado de baja sigue visible en el histórico del
  inmueble y en los resúmenes, igual que sus movimientos.

### Inmueble archivado y borrado

- **R-SRV-20.** No se puede crear un contrato de servicio en un inmueble
  archivado (R-INM-23).
- **R-SRV-31.** Los contratos de un inmueble archivado están en solo lectura:
  no se modifican, no se dan de baja ni se borran, salvo perder `contactId` al
  borrar el contacto (R-CON-18). Para corregirlos, se desarchiva el inmueble
  (R-INM-22).
- **R-SRV-32.** Un contrato con al menos un movimiento enlazado no se puede
  borrar; solo se puede dar de baja (R-SRV-17).
- **R-SRV-33.** Un contrato sin movimientos enlazados se puede borrar.

### Avisos

- **R-SRV-21.** En v1 los avisos de vencimiento de contratos de servicio solo
  se muestran dentro de la app: no hay email ni cron (ADR-0004).
- **R-SRV-22.** Un contrato de un inmueble archivado no genera avisos
  (R-INM-25).
- **R-SRV-34.** La fecha del aviso de un contrato vigente es `renewalDate` si
  tiene valor y, si no, `endDate`. Sin ninguna de las dos no hay aviso. La
  antelación es la del usuario (R-USR-46, R-USR-47).

## Casos límite

| Caso | Resultado | Regla |
|---|---|---|
| La petición de alta trae otro `owner_id` | Se usa el de la sesión | R-SRV-02 |
| Leer o borrar el `id` de un contrato de otro usuario | Falla como "no existe" | R-SRV-04, R-SRV-05 |
| Crear con el `propertyId` de un inmueble de otro usuario | Falla como "no existe" | R-SRV-06 |
| `serviceType` = `"phone"` | Se rechaza | R-SRV-07 |
| `holder` vacío o `"landlord"` | Se rechaza | R-SRV-08 |
| `provider` = `"  Iberdrola  "` | Se guarda `"Iberdrola"` | R-SRV-09 |
| `provider` vacío | Se rechaza | R-SRV-23 |
| `contactId` de un contacto de otro usuario | Falla como "no existe" | R-SRV-24 |
| `holder` = `tenant` sin `tenantId` | Se rechaza | R-SRV-25 |
| `holder` = `other` con `holderName` vacío | Se rechaza | R-SRV-26 |
| `referenceAmount` = `0`, `-10` o `12.345` | Se rechaza | R-SRV-11 |
| `referenceAmount` sin `periodicity` | Se acepta | R-SRV-27 |
| `periodicity` = `"weekly"` | Se rechaza | R-SRV-12 |
| Seguro de hogar y seguro de impago vigentes en el mismo inmueble | Se aceptan | R-SRV-28 |
| Comunidad gestionada por un administrador de fincas | `provider` = el administrador; `contactId` = su contacto en la agenda | R-SRV-24 |
| `documentUrl` = `"javascript:alert(1)"` | Se rechaza | R-SRV-13 |
| `endDate` anterior a `startDate` | Se rechaza | R-SRV-15 |
| `endDate` = hoy | Vigente hasta el final del día | R-SRV-16 |
| Cambio de comercializadora de luz | Baja del antiguo y alta de uno nuevo | R-SRV-18 |
| `provider` mal escrito al darlo de alta | Se corrige editando | R-SRV-30 |
| Cambiar `propertyId` de un contrato | Se rechaza | R-SRV-29 |
| Crear o modificar un contrato en un inmueble archivado | Se rechaza | R-SRV-20, R-SRV-31 |
| Borrar un contrato con una factura enlazada | Se rechaza; se puede dar de baja | R-SRV-32 |
| Seguro con `renewalDate` y sin `endDate` | El aviso usa `renewalDate` | R-SRV-34 |

## Permisos

| Acción | Dueño (`owner`) | Otro usuario | Admin (`admin`) |
|---|---|---|---|
| Crear | Sí, en sus inmuebles no archivados (R-SRV-20) | No | No, para otro usuario |
| Ver y listar | Sí, solo los suyos | No | No ve contenido ajeno |
| Modificar y dar de baja | Sí, si el inmueble no está archivado (R-SRV-31) | No | No |
| Borrar | Sí, sin movimientos y con el inmueble sin archivar (R-SRV-31 a R-SRV-33) | No | No |

- El admin no ve contratos de servicio ni puede suplantar a un usuario
  (ADR-0002).
- Un admin que use la app como usuario es el dueño de sus propios contratos y
  sigue estas mismas reglas.
- Cuando se elimina la cuenta de un usuario, sus contratos de servicio se
  borran con sus inmuebles (R-INM-27, R-USR-25).

## Referencias

- Glosario: `docs/producto/glosario.md`.
- Inmueble: `docs/dominio/inmueble.md` (R-INM-14, R-INM-22, R-INM-23,
  R-INM-25, R-INM-27).
- Contacto e inquilino: `docs/dominio/contacto.md` y `docs/dominio/alquiler.md`.
- Avisos: `docs/dominio/usuario.md` (R-USR-46, R-USR-47).
