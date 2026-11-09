# ADR-0009: Backups

Estado: Aceptada (2026-11-09)

## Contexto

La template no tiene backups. Al ser un SaaS, perder datos es inaceptable.

## Decisión

- Un contenedor del stack prod hace `pg_dump` cada día.
- Retención: 7 copias diarias y 4 semanales.
- Destino: una carpeta del NAS montada por NFS en el host.
- El procedimiento de restauración se documenta y se prueba antes de la release
  v1.

## Consecuencias

- El NAS está en la misma red y en el mismo sitio que el host. Protege ante
  fallos del disco del host, pero no ante incendio, robo o ransomware.
- Una copia fuera de casa queda como issue futura.
