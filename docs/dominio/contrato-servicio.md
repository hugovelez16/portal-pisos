# Contrato de servicio (`ServiceContract`)

Estado: reglas de F1 (issue #3). Sale de la sección "Contrato de servicio" de
`borrador-modelo.md`, de sus decisiones Q2, Q4, P7 y P8, de ADR-0002, ADR-0004
y ADR-0005, y de las reglas de archivado de `inmueble.md`. Las dudas sin
decidir están en `docs/preguntas-abiertas.md` (P-SRV-1 a P-SRV-10).

Un contrato de servicio es todo lo que un inmueble tiene con un proveedor y,
normalmente, un número de contrato o póliza: agua, luz, gas, TV, internet,
seguro, comunidad u otro. El campo `serviceType` dice qué es. El titular
(`holder`) dice a nombre de quién está y, por tanto, quién lo paga.

## Campos

| Campo | Código | Tipo | Obligatorio | Nota |
|---|---|---|---|---|
| Identificador | `id` | identificador | Sí | Lo asigna el sistema |
| Propietario | `owner_id` | referencia a `user` | Sí | Usuario de la sesión al crear |
| Inmueble | `propertyId` | referencia a `Property` | Sí | Inmueble del mismo usuario |
| Tipo de servicio | `serviceType` | `ServiceType` | Sí | Valores en R-SRV-07 |
| Proveedor | `provider` | texto | Pendiente (P-SRV-10) | Compañía, aseguradora, administrador de fincas... |
| Número de contrato o póliza | `contractNumber` | texto | No | |
| Titular | `holder` | enumerado | Sí | `owner`, `tenant` u `other` (R-SRV-08) |
| Persona de contacto | `contactName` | texto | No | |
| Teléfono de contacto | `contactPhone` | texto | No | |
| Email de contacto | `contactEmail` | texto | No | Formato en R-SRV-10 |
| Importe de referencia | `referenceAmount` | importe en EUR | No | Formato en R-SRV-11 |
| Periodicidad | `periodicity` | enumerado | No | Valores en R-SRV-12 |
| Fecha de alta | `startDate` | fecha | No | |
| Fecha de baja | `endDate` | fecha | No | Vacía: sin baja |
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
- **R-SRV-10.** `contactEmail`, si tiene valor, tiene un único `@` con texto
  delante y un dominio con al menos un punto detrás; si no, se rechaza.
- **R-SRV-11.** `referenceAmount`, si tiene valor, es mayor que 0, tiene como
  mucho 2 decimales y está en EUR (P8).
- **R-SRV-12.** `periodicity`, si tiene valor, es uno de: `monthly`
  (mensual), `bimonthly` (bimestral), `quarterly` (trimestral), `semiannual`
  (semestral) o `annual` (anual).
- **R-SRV-13.** `documentUrl`, si tiene valor, es una URL absoluta con esquema
  `http` o `https`; cualquier otro esquema se rechaza. La app no descarga ni
  comprueba su contenido (ADR-0005, mismo criterio que R-INM-09 y R-INM-10).
- **R-SRV-14.** `referenceAmount` es solo informativo: no crea movimientos
  (`Transaction`) ni se suma en los resúmenes (P3b: sin recurrencia en v1).

### Vigencia, baja e histórico (Q4)

- **R-SRV-15.** Si `startDate` y `endDate` tienen valor, `endDate` es igual o
  posterior a `startDate`.
- **R-SRV-16.** Un contrato está vigente si no tiene `endDate` o si su
  `endDate` es hoy o posterior; si no, está dado de baja.
- **R-SRV-17.** Dar de baja un contrato es poner su `endDate`. La baja no
  borra el contrato ni modifica los movimientos enlazados a él.
- **R-SRV-18.** Para cambiar de compañía o de titular, el contrato vigente se
  da de baja con `endDate` y se crea un contrato nuevo (Q4). Los movimientos
  anteriores siguen enlazados al contrato antiguo.
- **R-SRV-19.** Un contrato dado de baja sigue visible en el histórico del
  inmueble y en los resúmenes, igual que sus movimientos.

### Inmueble archivado

- **R-SRV-20.** No se puede crear un contrato de servicio en un inmueble
  archivado (R-INM-23).

El borrado de un contrato con movimientos enlazados está pendiente (P-SRV-7).

### Avisos

- **R-SRV-21.** En v1 los avisos de vencimiento de contratos de servicio solo
  se muestran dentro de la app: no hay email ni cron (ADR-0004).
- **R-SRV-22.** Un contrato de un inmueble archivado no genera avisos
  (R-INM-25).

## Casos límite

| Caso | Resultado | Regla |
|---|---|---|
| La petición de alta trae otro `owner_id` | Se usa el de la sesión | R-SRV-02 |
| Leer o borrar el `id` de un contrato de otro usuario | Falla como "no existe" | R-SRV-04, R-SRV-05 |
| Crear con el `propertyId` de un inmueble de otro usuario | Falla como "no existe" | R-SRV-06 |
| `serviceType` = `"phone"` | Se rechaza | R-SRV-07 |
| `holder` vacío o `"landlord"` | Se rechaza | R-SRV-08 |
| `provider` = `"  Iberdrola  "` | Se guarda `"Iberdrola"` | R-SRV-09 |
| `contactEmail` = `"seguros@"` o `"a@b"` | Se rechaza | R-SRV-10 |
| `referenceAmount` = `0`, `-10` o `12.345` | Se rechaza | R-SRV-11 |
| `periodicity` = `"weekly"` | Se rechaza | R-SRV-12 |
| Seguro con prima anual de 350 EUR | `referenceAmount` = `350`, `periodicity` = `annual` | R-SRV-11, R-SRV-12 |
| Comunidad gestionada por un administrador de fincas | `provider` = el administrador; `contactName` = su persona de contacto | Borrador |
| `documentUrl` = `"javascript:alert(1)"` | Se rechaza | R-SRV-13 |
| `endDate` anterior a `startDate` | Se rechaza | R-SRV-15 |
| `endDate` = hoy | Vigente hasta el final del día | R-SRV-16 |
| `endDate` futura | Vigente hasta esa fecha | R-SRV-16 |
| Cambio de comercializadora de luz | Baja del antiguo y alta de uno nuevo | R-SRV-18 |
| El agua pasa del propietario al inquilino | Baja del antiguo y alta con `holder` = `tenant` | R-SRV-18 |
| Crear un contrato en un inmueble archivado | Se rechaza | R-SRV-20 |

## Permisos

| Acción | Dueño (`owner`) | Otro usuario | Admin (`admin`) |
|---|---|---|---|
| Crear | Sí, en sus inmuebles no archivados (R-SRV-20) | No | No, para otro usuario |
| Ver y listar | Sí, solo los suyos | No | No ve contenido ajeno |
| Modificar y dar de baja | Sí (P-SRV-5 para inmuebles archivados) | No | No |
| Borrar | Sí (P-SRV-7 si tiene movimientos) | No | No |

- El admin no ve contratos de servicio ni puede suplantar a un usuario
  (ADR-0002).
- Un admin que use la app como usuario es el dueño de sus propios contratos y
  sigue estas mismas reglas.
- Cuando el admin elimina la cuenta de un usuario, sus contratos de servicio se
  borran con sus inmuebles (R-INM-27).

## Referencias

- Glosario: `docs/producto/glosario.md`.
- Inmueble: `docs/dominio/inmueble.md` (R-INM-14, R-INM-23, R-INM-25, R-INM-27).
- Entidades relacionadas, cada una con su fichero cuando exista:
  `Transaction` (enlace opcional al contrato), `Tenant` y `Contact`.
