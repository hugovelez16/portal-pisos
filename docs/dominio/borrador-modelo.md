# Borrador del modelo de dominio

Estado: BORRADOR. Sale de las notas en papel del usuario (2026-11-09). Cuando
se cierre, se separará en un fichero por agregado (`docs/dominio/<agregado>.md`)
con sus reglas.

## Idea central

La plataforma sustituye el cuaderno que el propietario lleva de cada piso. Por
cada inmueble quiere saber:

1. Su ficha: datos fijos, contratos de servicio y personas de contacto.
2. Quién vive en él y con qué contrato.
3. Todo lo que cuesta y todo lo que ingresa.

## Entidades

### Inmueble (`Property`)

- Dirección.
- Datos registrales: registro, escritura (documento o enlace) y referencia
  catastral.
- Notas libres.
- Pertenece a un usuario (falta decidir la copropiedad: P2).

### Contrato de servicio (`ServiceContract`)

Una sola entidad para todo lo que tiene proveedor y número de contrato. El
campo `tipo` dice qué es.

- `tipo`: agua, luz, gas, TV, internet, seguro, comunidad u otro.
- Proveedor o empresa: aseguradora, comercializadora, administrador de fincas…
- Número de contrato o póliza.
- **Titular**: propietario, inquilino u otro. Es la regla que decide quién paga
  (por ejemplo, el agua a nombre del inquilino y la luz a nombre del
  propietario).
- Contacto: teléfono, email y persona de contacto.
- Importe de referencia y periodicidad (opcional; por ejemplo, el seguro anual
  o la comunidad mensual).
- Datos extra: texto libre.
- Activo o dado de baja, con fechas (pendiente: Q4).

Casos particulares:

- **Comunidad**: el proveedor es la empresa contable o el administrador; el
  contacto es la persona de contacto de esa empresa.
- **Seguro**: aseguradora, número de póliza, email y teléfono de contacto, y
  prima anual.

### Contacto de interés (`Contact`)

- Nombre, rol o oficio (butanero, técnico de caldera, fontanero, limpieza…),
  teléfono, email y notas.
- Vinculado a uno o varios inmuebles (pendiente: Q3).

### Inquilino (`Tenant`)

- Nombre, DNI o NIE, teléfono y email.
- Documentos (DNI…): fichero subido o enlace a Drive (pendiente: Q2).

### Contrato de alquiler (`Lease`)

- Inmueble e inquilino titular (normalmente uno, aunque vivan más personas).
- Fecha de inicio y de fin.
- Renta base.
- Qué suministros paga el inquilino directamente y cuáles se le repercuten.
- Documento firmado en PDF: fichero o enlace (Q2).

### Movimiento (`Transaction`)

Cada apunte económico, siempre de un inmueble.

- Tipo: ingreso o gasto.
- Fecha, importe, categoría y notas.
- Opcional: contrato de servicio o de alquiler al que se refiere, y justificante.

Gastos típicos: luz, agua, comunidad, seguro (anual), reparaciones (técnico del
calentador), butano, limpieza entre inquilinos y otros.

**Cobro de alquiler** (pendiente: Q1). Un cobro tiene la renta base más los
suministros que se le repercuten al inquilino, como luz o agua cuando están a
nombre del propietario. El objetivo es ver por piso:
`ingresos (base + repercutido) - gastos (luz, agua, comunidad, seguro, extras) = neto`.

## Decisiones del borrador (2026-11-09)

- Q1. **Cobro con líneas.** Un cobro de alquiler tiene una línea de renta base
  y una línea por cada suministro repercutido. Cada línea repercutida puede
  enlazarse al gasto (factura) del que sale, para comparar lo repercutido con
  lo pagado.
- Q2. **En v1 solo enlaces.** Los documentos (DNI, contrato firmado, escritura,
  justificantes) se guardan como URL de texto. No se suben ficheros ni se
  almacenan datos sensibles en el servidor. La subida de ficheros queda como
  issue futura.
- Q3. **Agenda común por usuario.** Un contacto se vincula a uno o varios
  inmuebles (relación N:M).
- Q4. **Histórico de contratos de servicio.** Para cambiar de compañía o de
  titular, el contrato vigente se da de baja con fecha de fin y se crea uno
  nuevo. Los movimientos antiguos siguen enlazados al contrato que estaba
  vigente entonces.
- P2. **Sin copropiedad en v1.** Cada inmueble tiene un único dueño, que es el
  usuario. Compartir inmuebles queda como issue futura.
- P3. **Categorías fijas y personalizables.** Hay una lista base definida en el
  dominio (luz, agua, gas, comunidad, seguro, IBI, hipoteca, reparaciones,
  limpieza, butano, otros) y el usuario puede añadir las suyas.
- P3b. **Apuntes recurrentes con propuesta y confirmación** (sustituye "sin
  recurrencia en v1", decisión del 2026-11-13, #21). Los apuntes se meten a
  mano, se pueden duplicar y, además, una plantilla recurrente propone los
  periódicos para que el usuario los confirme u omita; nada se apunta solo.
  Reglas en `docs/dominio/recurrente.md`.
- P5. **La hipoteca es un gasto más** (categoría `hipoteca`). No se modela el
  préstamo.
- P7. **Vistas de v1:**
  - Resumen por piso (ingresos, gastos y neto, filtrable por mes o año).
  - Resumen global con comparativa entre pisos.
  - Exportación de movimientos filtrados a CSV.
  - Avisos de vencimiento de contratos de alquiler y de servicio. Sin
    resolver: ¿se avisa solo dentro de la app o también por email?
- P8. **Solo EUR y sin cálculos fiscales en v1.**

## Backlog futuro (se convertirá en issues cuando exista el repo)

- Subida de ficheros (S3 o MinIO) como alternativa a los enlaces.
- Compartir un inmueble con otros usuarios o copropiedad con porcentajes.
- Plantillas de apuntes recurrentes.
- Modelado del préstamo hipotecario (separar capital e intereses).
- Fiscalidad: gastos deducibles, amortización, ayuda para la Renta.
- Varias monedas.
