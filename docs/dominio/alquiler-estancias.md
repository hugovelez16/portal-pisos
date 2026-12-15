# Alquiler: estancias de precio total y cobros parciales

Estado: reglas de la issue #248, decididas con el usuario (2026-12-15).
Amplía `alquiler.md` (campos y R-ALQ-12, R-ALQ-33) y `movimiento.md` (cobro,
R-MOV-15 a R-MOV-18).

Un piso de uso turístico se alquila por estancias de 15 días, una semana o un
fin de semana, con un precio cerrado para toda la estancia, y se reserva con
meses de antelación. Se cobra por partes (por ejemplo, la mitad por
adelantado). El contrato elige un modo de precio; en modo `total` el cobro es
una parte del precio y la app dice cuánto queda por cobrar.

## Reglas

- **R-EST-01.** Un contrato tiene `priceMode`, obligatorio, con valor
  `monthly` (renta mensual) o `total` (precio cerrado de la estancia). Lo elige
  el usuario al crear el contrato; no se deduce de las fechas ni de la
  duración. Los contratos anteriores a este cambio pasan a `monthly`.
- **R-EST-02.** `baseRent` es la renta mensual si `priceMode` = `monthly` y el
  precio total de toda la estancia si es `total`. En ambos casos es un importe
  en EUR mayor que 0 (R-ALQ-12).
- **R-EST-03.** No hay inmueble "turístico": un mismo inmueble puede tener
  contratos `monthly` y `total`.
- **R-EST-04.** Con cobros enlazados, `priceMode` no se puede cambiar; sin
  cobros, sí.
- **R-EST-05.** La fianza (R-ALQ-34) y los suministros repercutidos
  (R-ALQ-19) funcionan igual en los dos modos.
- **R-EST-06.** En un contrato `total`, la línea `baseRent` de un cobro
  (R-MOV-16) es una parte del precio: puede ser menor, igual o mayor que lo
  que queda por cobrar. Un contrato `total` admite varios cobros.
- **R-EST-07.** Un contrato `total` se puede cobrar aunque no esté vigente,
  incluidos los futuros (R-ALQ-14); la fecha del cobro no tiene que estar entre
  `startDate` y la fecha de fin efectiva.
- **R-EST-08.** Queda por cobrar de un contrato `total` es `baseRent` menos la
  suma de las líneas `baseRent` de todos sus cobros, en céntimos (R-MOV-08).
  No existe en los contratos `monthly`.
- **R-EST-09.** Si lo cobrado supera `baseRent`, se acepta y queda por cobrar
  es negativo; la app muestra el aviso "Cobrado de más" con la diferencia.
- **R-EST-10.** Los resúmenes de renta mensual esperada no cuentan los
  contratos `total`: su `baseRent` no es mensual. El aviso de vencimiento
  (R-ALQ-36) y el borrado (R-ALQ-35) no cambian.
- **R-EST-11.** Toda consulta de cobros y de queda por cobrar filtra por el
  `owner_id` de la sesión (ADR-0002).
- **R-EST-12.** El listado de inquilinos ofrece el filtro "Con contrato
  vigente": los inquilinos no archivados (R-ALQ-28, R-ALQ-29) con al menos un
  contrato vigente hoy (R-ALQ-13, R-ALQ-14, R-ALQ-31). Cada uno se muestra con
  el inmueble y las fechas de inicio y de fin efectiva de sus contratos
  vigentes. No cambia el significado de la pestaña "Activos" (no archivado).
  Filtra por `owner_id` de la sesión (R-ALQ-03).

## Casos límite

| Caso | Resultado | Regla |
|---|---|---|
| Contrato sin `priceMode` | Se rechaza | R-EST-01 |
| Contrato del verano que viene, `total` de 900 | Se acepta; queda por cobrar 900 | R-EST-02, R-EST-08 |
| Cobro de 450 y otro de 450 a un `total` de 900 | Queda por cobrar 0 | R-EST-06, R-EST-08 |
| Cobro de 500 a un `total` de 450 | Se acepta con "Cobrado de más" de 50 | R-EST-09 |
| Cobro con fecha anterior a `startDate` en un `total` | Se acepta | R-EST-07 |
| Cambiar `monthly` a `total` con un cobro | Se rechaza | R-EST-04 |
| Cambiar `monthly` a `total` sin cobros | Se acepta | R-EST-04 |
| Contrato `total` con `baseRent` = `0` | Se rechaza | R-EST-02 |
| Queda por cobrar de un contrato `monthly` | No existe | R-EST-08 |
| Contrato `total` en el resumen de renta mensual | No suma | R-EST-10 |
| Contrato de otro usuario | Falla como "no existe" | R-EST-11 |
| Inquilino con contrato solo futuro o finalizado | No sale en "Con contrato vigente" | R-EST-12 |
| Inquilino archivado con contrato vigente | No sale en "Con contrato vigente" | R-EST-12 |

## Referencias

- `alquiler.md`, `movimiento.md`, `enlaces.md` y `contrato-servicio.md` en
  `docs/dominio/`.
- Diseño: `docs/producto/2026-12-15-estancias-y-enlaces-design.md`.
