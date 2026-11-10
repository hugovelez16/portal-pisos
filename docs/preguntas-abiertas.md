# Preguntas abiertas

Aquí solo se apunta lo que sigue sin decidir. Cuando una pregunta se cierra, la
respuesta pasa a un ADR (`docs/decisiones/`), al dominio (`docs/dominio/`) o al
producto (`docs/producto/vision.md`), y se borra de este fichero.

## Pendientes

| Tema | Pregunta | Bloquea |
|---|---|---|
| RGPD | ¿Quién figura como responsable del tratamiento en el aviso legal y en la política de privacidad: Vesotel o el usuario como persona física? | Textos legales (F5) |
| P-INM-1 | ¿La dirección es un único texto o se separa en campos (calle, número, piso, código postal, municipio, provincia)? ¿Hace falta además un nombre corto o alias del piso para los listados? | Campos de `Property`, diseño (F2) |
| P-INM-2 | ¿Un mismo usuario puede tener dos inmuebles con la misma dirección o la misma referencia catastral? | Reglas de unicidad de `Property` |
| P-INM-3 | Inmueble archivado: ¿se puede desarchivar? ¿Admite contratos o movimientos nuevos? ¿Se puede archivar con un contrato de alquiler vigente? ¿Cuenta en los resúmenes y avisos? | Reglas de archivado, resúmenes (borrador-modelo.md, P7) |
| P-INM-4 | ¿Se valida el formato de la referencia catastral (20 caracteres alfanuméricos) o se acepta cualquier texto? | Validación de `cadastralReference` |
| P-INM-5 | ¿Un inmueble que solo tiene contactos vinculados se puede borrar (quitando los vínculos y conservando los contactos)? | Regla de borrado de `Property` |
| P-INM-6 | Cuando el admin borra la cuenta de un usuario (ADR-0002), ¿se borran sus inmuebles aunque tengan contratos o movimientos (R-INM-14 no aplica) o hace falta otro tratamiento? | Borrado de cuenta, reglas de `Property` |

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
