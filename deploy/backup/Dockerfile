# Imagen del servicio backup: postgres:16-alpine (pg_dump) con backup.sh dentro.
# Contexto de build: deploy/backup/. Ver docs/arquitectura/infra.md.
FROM postgres:16-alpine

COPY backup.sh /backup.sh

# Sin root: usuario postgres (uid 70) de la imagen. El destino del NAS debe ser escribible
# por ese uid (o el de BACKUP_USER en el compose).
USER postgres

ENTRYPOINT ["sh", "/backup.sh"]
