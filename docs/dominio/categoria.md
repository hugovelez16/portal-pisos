# Categoría (`Category`)

Estado: reglas de F1 (issues #6 y #50). Sale de `movimiento.md` al dividirlo
(issue #50), de las decisiones P3 y P5 de `borrador-modelo.md`, de ADR-0002 y
de las decisiones del usuario (2026-11-10). Las reglas conservan el prefijo
`R-MOV` porque nacieron en `movimiento.md`.

Cada movimiento (`Transaction`) tiene una categoría. Hay una lista base, común
a todos los usuarios, y cada usuario puede añadir las suyas (P3).

## Campos

| Campo | Código | Tipo | Obligatorio | Nota |
|---|---|---|---|---|
| Identificador | `id` | identificador | Sí | Lo asigna el sistema |
| Propietario | `owner_id` | referencia a `user` | Solo en las propias | Vacío en las categorías base |
| Código | `code` | texto | Solo en las base | Identificador fijo de la lista base |
| Nombre | `name` | texto | Sí | Lo que se muestra en la UI |
| Tipo | `kind` | `income` o `expense` | Sí | Ingreso o gasto (R-MOV-36) |
| Archivada | `archivedAt` | fecha y hora | No | Solo en las propias (R-MOV-41) |

Lista base de gasto (P3 y P5): luz (`electricity`), agua (`water`), gas
(`gas`), comunidad (`community`), seguro (`insurance`), IBI (`propertyTax`),
hipoteca (`mortgage`), reparaciones (`repairs`), limpieza (`cleaning`), butano
(`butane`) y otros (`other`).

Lista base de ingreso: alquiler (`rent`), suministros repercutidos
(`passThrough`), fianza (`deposit`) y otros ingresos (`otherIncome`).

## Reglas

Cada regla es una frase verificable. El código y los tests citan su ID.

- **R-MOV-22.** Las categorías base son las de las dos listas base, las ve
  todo usuario y nadie las crea, modifica ni borra.
- **R-MOV-23.** Una categoría propia pertenece al usuario que la crea
  (`owner_id` de la sesión) y solo la ve y usa él.
- **R-MOV-24.** El `name` de una categoría propia es obligatorio y no puede
  quedar vacío ni con solo espacios.
- **R-MOV-25.** La hipoteca se apunta como gasto de la categoría `mortgage`;
  no se modela el préstamo (P5).
- **R-MOV-36.** Toda categoría tiene `kind` (`income` o `expense`). En una
  categoría propia se elige al crearla y no cambia después.
- **R-MOV-37.** Un movimiento solo usa una categoría de su mismo `kind`: un
  ingreso, una de ingreso; un gasto, una de gasto.
- **R-MOV-38.** Un cobro de alquiler (R-MOV-15) lleva la categoría base
  `rent`.
- **R-MOV-39.** El `name` de una categoría propia es único entre las
  categorías propias del usuario, sin distinguir mayúsculas, y no coincide con
  el nombre de ninguna categoría base.
- **R-MOV-40.** Una categoría propia se puede renombrar; el nombre nuevo
  cumple R-MOV-24 y R-MOV-39, y sus movimientos no cambian.
- **R-MOV-41.** Una categoría propia sin movimientos ni plantillas
  recurrentes se puede borrar. Una con movimientos o plantillas (R-REC-31) no
  se borra, se archiva: deja de ofrecerse para movimientos nuevos y sus
  movimientos la conservan.

## Casos límite

| Caso | Resultado | Regla |
|---|---|---|
| Renombrar o borrar la categoría base `water` | Se rechaza | R-MOV-22 |
| Usar la categoría propia de otro usuario | Falla como "no existe" | R-MOV-03, R-MOV-23 |
| Categoría propia con `name` = `"  "` | Se rechaza | R-MOV-24 |
| Gasto con la categoría `rent` | Se rechaza | R-MOV-37 |
| Cobro con la categoría `otherIncome` | Se rechaza | R-MOV-38 |
| Categoría propia `"Jardín"` si ya existe `"jardín"` | Se rechaza | R-MOV-39 |
| Categoría propia `"Luz"` | Se rechaza: coincide con una base | R-MOV-39 |
| Borrar una categoría propia con un movimiento | Se archiva | R-MOV-41 |

## Permisos

| Acción | Dueño (`owner`) | Otro usuario | Admin (`admin`) |
|---|---|---|---|
| Crear categorías propias | Sí, a su nombre | No aplica | No, para otro usuario |
| Usar, renombrar, borrar o archivar las propias | Sí | No | No |

- Si se elimina una cuenta, se borran sus categorías propias con ella
  (R-INM-27, R-USR-25).

## Referencias

- Glosario: `docs/producto/glosario.md`.
- Movimientos: `docs/dominio/movimiento.md`.
