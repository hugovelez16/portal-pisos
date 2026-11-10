# Preguntas abiertas

Aquí solo se apunta lo que sigue sin decidir. Cuando una pregunta se cierra, la
respuesta pasa a un ADR (`docs/decisiones/`), al dominio (`docs/dominio/`) o al
producto (`docs/producto/vision.md`), y se borra de este fichero.

## Pendientes

| Tema | Pregunta | Bloquea |
|---|---|---|
| RGPD | ¿Quién figura como responsable del tratamiento en el aviso legal y en la política de privacidad: Vesotel o el usuario como persona física? | Textos legales (F5) |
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
