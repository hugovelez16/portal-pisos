# ADR-0005: Documentos como enlaces

Estado: Aceptada (2026-11-09)

## Contexto

Los usuarios quieren asociar documentos a sus pisos: el DNI del inquilino, el
contrato firmado, la escritura y justificantes. Si se guardan en el servidor
DNIs de terceros, el operador pasa a ser responsable de datos sensibles (RGPD,
cifrado y backups).

## Decisión

- En v1 los documentos se guardan solo como enlaces de texto (Drive u otro
  servicio). No se suben ficheros.
- Cada elemento admite varios enlaces, cada uno con un nombre (actualizado
  en #195; antes era una URL única). Las reglas están en
  `docs/dominio/enlaces.md` (R-ENL-01 a R-ENL-10).

## Consecuencias

- Sin almacenamiento de ficheros en v1: no hay S3 ni MinIO, ni datos sensibles
  en disco.
- Si el usuario borra el fichero en su Drive, el enlace se rompe sin que la app
  lo sepa.
- La subida de ficheros queda como issue futura.
