# Preguntas abiertas

Aquí solo se apunta lo que sigue sin decidir. Cuando una pregunta se cierra, la
respuesta pasa a un ADR (`docs/decisiones/`), al dominio (`docs/dominio/`) o al
producto (`docs/producto/vision.md`), y se borra de este fichero.

## Pendientes

| Tema | Pregunta | Bloquea |
|---|---|---|
| RGPD | ¿Quién figura como responsable del tratamiento en el aviso legal y en la política de privacidad: Vesotel o el usuario como persona física? | Textos legales (F5) |
| P-ALQ-1 | ¿Un inmueble puede tener dos contratos de alquiler con fechas solapadas (por ejemplo, habitaciones alquiladas por separado) o se rechaza el solape? | Reglas de `Lease`, avisos y resúmenes |
| P-ALQ-2 | ¿La fecha de fin es siempre obligatoria? Si no, ¿un contrato sin fecha de fin está vigente desde su inicio? ¿Se modela la prórroga (tácita o pactada) o se crea un contrato nuevo al renovar? | Campo `endDate`, R-ALQ-11, R-ALQ-13 |
| P-ALQ-3 | DNI o NIE: ¿es obligatorio? ¿Se guarda en mayúsculas y sin espacios ni guiones? ¿Se valida el formato y la letra de control, o se acepta cualquier texto? ¿Se admiten pasaportes u otros documentos? | Campo `idNumber` |
| P-ALQ-4 | ¿Se puede borrar un inquilino con contratos, o un contrato con cobros o movimientos asociados? ¿Se archivan como los inmuebles? | Borrado de `Tenant` y `Lease`, permisos |
| P-ALQ-5 | ¿Con cuántos días de antelación aparece el aviso de vencimiento de un contrato de alquiler? ¿Lo puede cambiar el usuario? | Avisos de vencimiento (P7) |
| P-ALQ-6 | Rescisión anticipada: ¿se edita la fecha de fin o se guarda aparte la fecha de rescisión, conservando la pactada? | Campos de `Lease` |
| P-ALQ-7 | ¿La renta base es siempre mensual o tiene periodicidad? ¿Se modelan en v1 la fianza y la actualización anual de la renta, o quedan en notas? | Campo `baseRent`, cobros |
| P-ALQ-8 | ¿Se valida el formato del email del inquilino? ¿Se guarda en minúsculas? | Campo `email` de `Tenant` |
| P-ALQ-9 | ¿Se puede repercutir un tipo de suministro aunque el inmueble no tenga un contrato de servicio de ese tipo a nombre del propietario? ¿La lista de suministros repercutidos admite repetidos? | Campo `passThroughServiceTypes` |
| P-MOV-1 | Categorías propias: ¿el nombre es único por usuario (sin distinguir mayúsculas) y distinto de los de la lista base? ¿Se pueden renombrar? ¿Se puede borrar una que tiene movimientos, o solo las que no tienen ninguno? | `docs/dominio/movimiento.md` (R-MOV-24) |
| P-MOV-2 | La lista base (P3) solo tiene gastos. ¿Las categorías distinguen ingreso y gasto? ¿Qué categoría lleva un cobro de alquiler (por ejemplo, una base `rent`) y qué categorías base de ingreso hay? | `docs/dominio/movimiento.md` (R-MOV-22) |
| P-MOV-3 | R-INM-23 prohíbe movimientos nuevos en un inmueble archivado. ¿Sus movimientos existentes se pueden editar o borrar, o quedan en solo lectura? | `docs/dominio/movimiento.md` (R-MOV-14) |
| P-MOV-4 | Si un gasto está enlazado como origen de una línea repercutida, ¿borrarlo se rechaza o deja la línea sin enlace? ¿Un mismo gasto (factura bimestral) puede ser origen de varias líneas? | `docs/dominio/movimiento.md` (R-MOV-19) |
| P-MOV-5 | ¿Se admiten movimientos con fecha futura (por ejemplo, el seguro anual apuntado por adelantado)? | `docs/dominio/movimiento.md` (R-MOV-05) |
| P-MOV-6 | Exportación CSV: ¿separador `;` y coma decimal (Excel en español) o `,` y punto decimal? | `docs/dominio/movimiento.md` (R-MOV-32) |
| P-MOV-7 | Al duplicar un cobro, ¿las líneas repercutidas conservan el enlace al gasto de origen (`sourceExpenseId`) o se copian sin enlace para enlazar la factura del nuevo periodo? | `docs/dominio/movimiento.md` (R-MOV-28) |
| P-SRV-1 | El contacto de un contrato de servicio, ¿son campos propios (`contactName`, `contactPhone`, `contactEmail`) o un vínculo a un `Contact` de la agenda (Q3)? | Campos de `ServiceContract` |
| P-SRV-2 | Si `holder` es `tenant` u `other`, ¿se enlaza al `Tenant` concreto o se guarda el nombre del titular? | Campos de `ServiceContract` |
| P-SRV-3 | ¿Puede un inmueble tener a la vez dos contratos vigentes del mismo `serviceType` (por ejemplo, seguro de hogar y seguro de impago)? | Reglas de unicidad de `ServiceContract` |
| P-SRV-4 | ¿Qué fecha dispara el aviso de vencimiento de un contrato de servicio (`endDate` u otra fecha de renovación, como la del seguro anual)? La antelación es P-USR-5 | Avisos (P7) |
| P-SRV-5 | En un inmueble archivado, ¿se pueden modificar o dar de baja sus contratos de servicio? R-INM-23 solo prohíbe crear contratos nuevos | Permisos de `ServiceContract` |
| P-SRV-6 | ¿Se puede editar `provider` o `holder` de un contrato existente para corregir un error, o cualquier cambio de esos campos obliga a baja y alta (Q4)? | Edición de `ServiceContract` |
| P-SRV-7 | ¿Se puede borrar un contrato de servicio con movimientos enlazados? Si se puede, ¿qué pasa con esos movimientos (se desenlazan o se borran)? Si no, solo se podría dar de baja | Borrado de `ServiceContract` |
| P-SRV-8 | ¿`referenceAmount` y `periodicity` deben ir siempre juntos (los dos o ninguno) o son independientes? | Validación de `ServiceContract` |
| P-SRV-9 | ¿Se puede mover un contrato de servicio a otro inmueble (cambiar `propertyId`) o queda fijo al crearlo? | Edición de `ServiceContract` |
| P-SRV-10 | ¿`provider` es obligatorio o opcional? | Campos de `ServiceContract` |
| Usuario (P-USR-1) | Al eliminar su cuenta, ¿qué confirmación se pide al usuario (repetir contraseña, escribir el email...) y hay un plazo de gracia antes del borrado o es inmediato? | R-USR-24 a R-USR-26 |
| Usuario (P-USR-2) | Tras eliminar una cuenta, sus datos siguen en los backups (ADR-0009). ¿Cuánto tardan en desaparecer y cómo se cuenta en la política de privacidad? | Textos legales (F5) |
| Usuario (P-USR-3) | ¿En qué formato se exportan los datos: un JSON, un ZIP con un CSV por entidad u otro? | R-USR-29 |
| Usuario (P-USR-4) | ¿El bloqueo puede tener fecha de fin (`banExpires` de Better Auth) o solo es indefinido? ¿El motivo (`banReason`) es obligatorio? | R-USR-20 a R-USR-23 |
| Usuario (P-USR-5) | ¿Con cuántos días de antelación se avisa del vencimiento de un contrato de alquiler o de servicio? ¿Es igual para los dos? | R-USR-32 |
| Usuario (P-USR-6) | ¿Cómo se nombra a un admin (semilla, variable de entorno o desde `/admin`)? ¿Un admin puede bloquear, eliminar o quitar el rol a otro admin o a sí mismo? | R-USR-11, R-USR-19 |
| Usuario (P-USR-7) | Si alguien entra con Google con un email ya registrado con contraseña, ¿se vinculan las dos formas de acceso a la misma cuenta o se rechaza? | R-USR-02, R-USR-06 |
| Usuario (P-USR-8) | ¿Qué requisitos tiene la contraseña: solo longitud mínima (Better Auth usa 8) u otros? | R-USR-01 |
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
