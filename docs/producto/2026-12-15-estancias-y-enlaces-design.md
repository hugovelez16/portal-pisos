# Diseño: estancias de precio total, vínculo al crear y gastos repercutidos

Estado: decidido con el usuario el 2026-12-15. Cubre las issues 248, 249 y
250. Las reglas viven en `docs/dominio/alquiler-estancias.md` (R-EST-01 a
R-EST-11) y `docs/dominio/movimiento-vinculos.md` (R-MOV-42 a R-MOV-47).

## Decisiones

| Pregunta | Decisión |
|---|---|
| ¿Precio cerrado o mensual? (#248) | Campo `priceMode` en el contrato, elegido por el usuario; no se deduce de las fechas |
| ¿Se marca el inmueble como turístico? (#248) | No: el modo va en cada contrato |
| ¿Dónde se guarda el precio total? (#248) | En `baseRent`, que según el modo es mensual o total |
| ¿Cobro mayor que lo que queda? (#248) | Se acepta con el aviso "Cobrado de más" |
| ¿Contrato de alquiler en "Nuevo movimiento"? (#249) | Abre el flujo de cobro con el contrato; R-MOV-15 no cambia |
| ¿Cómo se enlaza gasto y cobro? (#250) | Ya existe: `sourceExpenseId` en las líneas `passThrough`; no hay datos nuevos |
| ¿Se agrupan gasto e ingreso? (#250) | No: solo se marca el gasto, con enlace al cobro |

## Cambios fuera de las reglas

- Los contratos existentes pasan a `priceMode` = `monthly` (migración con
  valor por defecto).
- Comprobar en el código al implementar #248 qué resúmenes y avisos suponen
  renta mensual (R-EST-10).
- `priceMode` no se cambia con cobros enlazados (R-EST-04). Es una restricción
  añadida por el diseño, no pedida en la issue.
- `alquiler.md` y `movimiento.md` están cerca de las 200 líneas; las reglas
  nuevas van en ficheros propios.

## Orden de implementación

1. #250: solo lectura y UI; no depende de las otras.
2. #249: selector; con contratos `total` se comporta como con cualquier
   alquiler.
3. #248: migración de `priceMode`, formulario de contrato, cobro parcial y
   "queda por cobrar".

La issue 250 deja de necesitar la label `modelo/opus`: no hay diseño de datos.
Las tres issues deben citar sus reglas y pasar a "Listo para agente" cuando se
fusione esta documentación.
