# Imagen del servicio backup: postgres:16-alpine (pg_dump) con backup.sh dentro.
# Contexto de build: deploy/backup/. Ver docs/arquitectura/infra.md.
FROM postgres:16-alpine

COPY backup.sh /backup.sh

ENTRYPOINT ["sh", "/backup.sh"]
