# Enlaces con nombre (`DocumentLink`)

Estado: reglas de la issue #195. Sustituye a los campos URL únicos de
inmueble, contrato de servicio, inquilino, contrato de alquiler y movimiento.
Parte de ADR-0002 (aislamiento) y ADR-0005 (documentos como enlaces).

Un enlace con nombre apunta a un documento que el usuario guarda en su nube
(Drive u otro). Cada elemento admite varios, por ejemplo "Parte 12/03/2026" o
"Póliza 2026" en un seguro del hogar.

## Campos

| Campo | Código | Tipo | Obligatorio | Nota |
|---|---|---|---|---|
| Enlaces | `links` | lista de `{ name, url }` | No | 0 a N, en el orden que fija el usuario |
| Nombre | `name` | texto | Sí | Alias del enlace |
| URL | `url` | texto | Sí | Dirección del documento |

`links` vive como columna JSON en la fila de cada elemento:

| Elemento | Sustituye a | Nombre por defecto al migrar |
|---|---|---|
| Movimiento | `receiptUrl` (R-MOV-12) | "Justificante" |
| Contrato de servicio | `documentUrl` (R-SRV-13) | "Documento" |
| Inquilino | `idDocumentUrl` (R-ALQ-07) | "Documento de identidad" |
| Contrato de alquiler | `signedContractUrl` (R-ALQ-07) | "Contrato firmado" |
| Inmueble | `deedUrl` (R-INM-09) | "Escritura" |

## Reglas

- **R-ENL-01.** Cada elemento de la tabla anterior tiene de 0 a 10 enlaces.
  Más de 10 se rechaza.
- **R-ENL-02.** `name` es obligatorio, se guarda sin espacios al principio ni
  al final y tiene entre 1 y 60 caracteres.
- **R-ENL-03.** `url` es obligatoria, tiene como máximo 2048 caracteres y es
  una URL absoluta con esquema `http` o `https`. Cualquier otro esquema
  (`javascript:`, `data:`, `file:`) se rechaza (igual que R-INM-09).
- **R-ENL-04.** La app no descarga ni comprueba el contenido de la URL; un
  enlace roto no es un error de validación (ADR-0005, R-INM-10).
- **R-ENL-05.** Los enlaces pertenecen a su elemento: se leen y se escriben
  solo con el `owner_id` de la sesión (ADR-0002). Un
  elemento de otro usuario no se puede ver ni modificar, tampoco sus enlaces.
- **R-ENL-06.** Guardar un elemento reemplaza su lista de enlaces entera por la
  enviada, en ese orden. Dos enlaces pueden compartir nombre o URL.
- **R-ENL-07.** Al migrar, cada URL actual no vacía pasa a un enlace con el
  nombre por defecto de la tabla; una URL vacía pasa a lista vacía.
- **R-ENL-08.** El botón de enlace abre la URL en pestaña nueva si hay un solo
  enlace; con varios despliega una lista con sus nombres, accesible con
  teclado. Sin enlaces no se pinta.
- **R-ENL-09.** La exportación de cuenta incluye todos los enlaces de cada
  elemento (nombre y URL, en orden).
- **R-ENL-10.** Al duplicar un movimiento o un cobro se copian sus enlaces.

## Casos límite

| Caso | Resultado | Regla |
|---|---|---|
| 11 enlaces | Se rechaza | R-ENL-01 |
| `name` = `"   "` | Se rechaza | R-ENL-02 |
| `name` de 61 caracteres | Se rechaza | R-ENL-02 |
| `url` = `"javascript:alert(1)"` | Se rechaza | R-ENL-03 |
| `url` = `"drive.google.com/x"` (sin esquema) | Se rechaza | R-ENL-03 |
| `url` válida pero el fichero ya no existe | Se acepta | R-ENL-04 |
| Elemento de otro usuario | No se encuentra | R-ENL-05 |
| Elemento con `receiptUrl` antes de migrar | Un enlace "Justificante" | R-ENL-07 |

## Decisiones relacionadas

- ADR-0002, ADR-0005 (actualizada en #195).
