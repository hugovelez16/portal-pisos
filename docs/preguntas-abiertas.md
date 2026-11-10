# Preguntas abiertas

Aquí solo se apunta lo que sigue sin decidir. Cuando una pregunta se cierra, la
respuesta pasa a un ADR (`docs/decisiones/`), al dominio (`docs/dominio/`) o al
producto (`docs/producto/vision.md`), y se borra de este fichero.

## Pendientes

| Tema | Pregunta | Bloquea |
|---|---|---|
| RGPD | ¿Quién figura como responsable del tratamiento en el aviso legal y en la política de privacidad: Vesotel o el usuario como persona física? | Textos legales (F5) |
| P-MOV-1 | Categorías propias: ¿el nombre es único por usuario (sin distinguir mayúsculas) y distinto de los de la lista base? ¿Se pueden renombrar? ¿Se puede borrar una que tiene movimientos, o solo las que no tienen ninguno? | `docs/dominio/movimiento.md` (R-MOV-24) |
| P-MOV-2 | La lista base (P3) solo tiene gastos. ¿Las categorías distinguen ingreso y gasto? ¿Qué categoría lleva un cobro de alquiler (por ejemplo, una base `rent`) y qué categorías base de ingreso hay? | `docs/dominio/movimiento.md` (R-MOV-22) |
| P-MOV-3 | R-INM-23 prohíbe movimientos nuevos en un inmueble archivado. ¿Sus movimientos existentes se pueden editar o borrar, o quedan en solo lectura? | `docs/dominio/movimiento.md` (R-MOV-14) |
| P-MOV-4 | Si un gasto está enlazado como origen de una línea repercutida, ¿borrarlo se rechaza o deja la línea sin enlace? ¿Un mismo gasto (factura bimestral) puede ser origen de varias líneas? | `docs/dominio/movimiento.md` (R-MOV-19) |
| P-MOV-5 | ¿Se admiten movimientos con fecha futura (por ejemplo, el seguro anual apuntado por adelantado)? | `docs/dominio/movimiento.md` (R-MOV-05) |
| P-MOV-6 | Exportación CSV: ¿separador `;` y coma decimal (Excel en español) o `,` y punto decimal? | `docs/dominio/movimiento.md` (R-MOV-32) |
| P-MOV-7 | Al duplicar un cobro, ¿las líneas repercutidas conservan el enlace al gasto de origen (`sourceExpenseId`) o se copian sin enlace para enlazar la factura del nuevo periodo? | `docs/dominio/movimiento.md` (R-MOV-28) |
| P-CON-1 | ¿Qué datos mínimos tiene un contacto: basta con el nombre o hace falta además al menos un teléfono o un email? | Validación de `Contact` |
| P-CON-2 | El rol u oficio, ¿es texto libre o una lista base que el usuario puede ampliar, como las categorías (P3)? | Campo `role` de `Contact`, diseño (F2) |
| P-CON-3 | ¿Se valida el formato del teléfono (por ejemplo, solo dígitos, espacios y `+`) o se acepta cualquier texto? | Validación de `phone` |
| P-CON-4 | ¿Se pueden crear o quitar vínculos con un inmueble archivado, o los vínculos quedan en solo lectura como el resto del inmueble (R-INM-23)? | Reglas de vínculos de `Contact` |
| P-CON-5 | ¿Un usuario puede tener dos contactos con el mismo nombre, o con el mismo teléfono o email? | Reglas de unicidad de `Contact` |

## Dónde viven las decisiones de la fase de definición (2026-11-09)

| Decisiones | Dónde |
|---|---|
| D1, D2, D3, D21 (repo, base de código, stack, UI kit) | ADR-0001 |
| D4, D9, D14, D15 (usuarios, aislamiento, admin, métricas) | ADR-0002 |
| D7 (login) | ADR-0003 |
| D8, D10 (email, avisos) | ADR-0004 |
| Q2 del borrador (documentos) | ADR-0005 |
| D5, D6, D25 (idioma git, ramas, merge, protección local) | ADR-0006 |
| D26 (versionado) | ADR-0007 |
| D16, D17, D19 (entornos, red, repo privado) | ADR-0008 |
| D18 (backups) | ADR-0009 |
| D20, D22, D23 (Figma, dispositivo, tema) | ADR-0010 |
| D11, D12, D13 (pagos, RGPD, nombre) | `docs/producto/vision.md` |
| D24, D27, D29 (issues, agentes, estructura de docs) | `docs/flujo/` y `AGENTS.md` |
| D28 (hoja de ruta) | `docs/specs/2026-11-09-base-proyecto-design.md` |
| P1 a P8 y Q1 a Q4 (dominio) | `docs/dominio/borrador-modelo.md` |
