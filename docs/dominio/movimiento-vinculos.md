# Movimiento: vínculo con contratos y gastos repercutidos

Estado: reglas de las issues #249 y #250, decididas con el usuario
(2026-12-15). Amplía `movimiento.md` (R-MOV-09 a R-MOV-11, R-MOV-15 a
R-MOV-21 y R-MOV-33) sin cambiar ninguna de ellas.

El alta de movimiento permite vincular el movimiento a un contrato del
inmueble. Un gasto repercutido al inquilino se reconoce porque una línea del
cobro lo cita; la lista lo marca. Ninguna de las dos funciones guarda datos
nuevos.

## Vincular a un contrato al crear (#249)

- **R-MOV-42.** El alta de movimiento ofrece un selector opcional "Vincular
  a" con los contratos de servicio y de alquiler del inmueble elegido
  (R-MOV-10), incluidos los de baja o finalizados (R-MOV-11). Al cambiar de
  inmueble, el selector se vacía.
- **R-MOV-43.** Si se elige un contrato de servicio, el movimiento se crea
  con `serviceContractId` (R-MOV-09).
- **R-MOV-44.** Si se elige un contrato de alquiler, la app abre el flujo de
  cobro (R-MOV-15) con contrato, inmueble, fecha y notas ya rellenos; no se
  crea un ingreso con `leaseId` sin líneas. Con `kind` = `expense` el selector
  no ofrece contratos de alquiler.

## Gastos repercutidos (#250)

- **R-MOV-45.** Un gasto está repercutido si alguna línea `passThrough` lo
  cita como `sourceExpenseId` (R-MOV-19); no se guarda ningún dato nuevo.
- **R-MOV-46.** La lista de movimientos marca el gasto repercutido con el
  importe repercutido (suma de esas líneas) frente al del gasto (R-MOV-20) y
  enlaza al cobro, o a los cobros si son varios (R-MOV-33). El gasto y el
  cobro no se agrupan.
- **R-MOV-47.** El filtro "Sin repercutir" lista los gastos con
  `serviceContractId` cuyo `serviceType` está en `passThroughServiceTypes`
  (R-ALQ-19) de algún contrato del mismo inmueble y que ninguna línea cita.
  Un gasto de un tipo que no se repercuta nunca no cuenta.

## Casos límite

| Caso | Resultado | Regla |
|---|---|---|
| Elegir un contrato de alquiler en el alta de un ingreso | Abre el flujo de cobro con el contrato | R-MOV-44 |
| Elegir un contrato de alquiler en el alta de un gasto | No se ofrece | R-MOV-44 |
| Cambiar de inmueble con un contrato elegido | El selector se vacía | R-MOV-42 |
| Gasto de luz citado por una línea de 40 (el gasto es 52) | Repercutido 40 de 52, enlaza al cobro | R-MOV-45, R-MOV-46 |
| Gasto de comunidad en un piso que solo repercute luz | No sale en "Sin repercutir" | R-MOV-47 |

## Referencias

- `movimiento.md`, `alquiler.md`, `alquiler-estancias.md` y
  `contrato-servicio.md` en `docs/dominio/`.
- Toda lectura filtra por el `owner_id` de la sesión (ADR-0002).
- Diseño: `docs/producto/2026-12-15-estancias-y-enlaces-design.md`.
