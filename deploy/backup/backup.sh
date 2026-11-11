#!/bin/sh
# Backups diarios de Postgres (ADR-0009, docs/arquitectura/infra.md).
#   backup.sh        bucle: un backup cada dia a BACKUP_TIME (HH:MM, hora del contenedor)
#   backup.sh once   un solo backup y sale (pruebas y ejecucion manual)
# Variables (sin valores aqui; ver infra.md): POSTGRES_USER, POSTGRES_PASSWORD,
# POSTGRES_DB, PGHOST, BACKUP_DIR, BACKUP_TIME, BACKUP_KEEP_DAILY, BACKUP_KEEP_WEEKLY,
# BACKUP_MOUNT_FSTYPES, BACKUP_MOUNTINFO, BACKUP_NOW.
set -eu

BACKUP_DIR="${BACKUP_DIR:-/backups}"
BACKUP_TIME="${BACKUP_TIME:-03:00}"
KEEP_DAILY="${BACKUP_KEEP_DAILY:-7}"
KEEP_WEEKLY="${BACKUP_KEEP_WEEKLY:-4}"
MOUNT_FSTYPES="${BACKUP_MOUNT_FSTYPES:-nfs nfs4 cifs smb3}"
MOUNTINFO="${BACKUP_MOUNTINFO:-/proc/self/mountinfo}"

export PGHOST="${PGHOST:-postgres}"
export PGUSER="${POSTGRES_USER:-app}"
export PGDATABASE="${POSTGRES_DB:-app}"
export PGPASSWORD="${POSTGRES_PASSWORD:-}"

info() { echo "[INFO] $*"; }
warn() { echo "[WARNING] $*" >&2; }
error() { echo "[ERROR] $*" >&2; }

# El destino debe ser un montaje de red y poder escribirse. Si el NAS no esta montado
# en el host, el bind mount apunta a un directorio del disco local: no se escribe.
comprobar_destino() {
    fstype=$(awk -v mp="$BACKUP_DIR" '$5 == mp { for (i = 6; i <= NF; i++) if ($i == "-") { print $(i + 1); exit } }' "$MOUNTINFO" 2>/dev/null || true)
    if [ -z "$fstype" ]; then
        error "$BACKUP_DIR no es un punto de montaje"
        return 1
    fi
    ok=0
    for permitido in $MOUNT_FSTYPES; do
        [ "$fstype" = "$permitido" ] && ok=1
    done
    if [ "$ok" -ne 1 ]; then
        error "$BACKUP_DIR es de tipo '$fstype', no un montaje de red ($MOUNT_FSTYPES): el NAS no esta montado en el host"
        return 1
    fi
    if ! mkdir -p "$BACKUP_DIR/daily" "$BACKUP_DIR/weekly" 2>/dev/null \
        || ! prueba=$(mktemp "$BACKUP_DIR/.escritura.XXXXXX" 2>/dev/null); then
        error "no se puede escribir en $BACKUP_DIR"
        return 1
    fi
    rm -f "$prueba"
}

# Deja las N copias mas recientes (el nombre lleva la fecha, el orden es cronologico).
retener() {
    carpeta="$1"
    conservar="$2"
    ls -1 "$carpeta" 2>/dev/null | grep '\.dump$' | sort \
        | awk -v k="$conservar" '{ a[NR] = $0 } END { for (i = 1; i <= NR - k; i++) print a[i] }' \
        | while read -r f; do
            rm -f "$carpeta/$f"
            info "retencion: borrada $carpeta/$f"
        done
}

hacer_backup() {
    comprobar_destino || return 1
    ahora="${BACKUP_NOW:-$(date '+%Y-%m-%d %H:%M:%S')}"
    sello=$(echo "$ahora" | sed 's/-//g; s/://g; s/ /-/')
    nombre="portal_pisos-$sello.dump"
    tmp="$BACKUP_DIR/daily/.$nombre.tmp"
    info "pg_dump de $PGDATABASE en $PGHOST hacia daily/$nombre"
    if ! pg_dump --format=custom --file="$tmp"; then
        rm -f "$tmp"
        error "pg_dump ha fallado"
        return 1
    fi
    if ! pg_restore --list "$tmp" >/dev/null; then
        rm -f "$tmp"
        error "el dump generado no es legible por pg_restore"
        return 1
    fi
    mv "$tmp" "$BACKUP_DIR/daily/$nombre"
    # Domingo (%u = 7): copia semanal.
    if [ "$(date -d "$ahora" '+%u')" = "7" ]; then
        cp "$BACKUP_DIR/daily/$nombre" "$BACKUP_DIR/weekly/$nombre"
        info "copia semanal weekly/$nombre"
    fi
    retener "$BACKUP_DIR/daily" "$KEEP_DAILY"
    retener "$BACKUP_DIR/weekly" "$KEEP_WEEKLY"
    info "backup completado: $nombre"
}

segundos_hasta() {
    objetivo=$(echo "$BACKUP_TIME" | awk -F: '{ print $1 * 3600 + $2 * 60 }')
    actual=$(date '+%H:%M:%S' | awk -F: '{ print $1 * 3600 + $2 * 60 + $3 }')
    echo $(((objetivo - actual + 86400) % 86400))
}

if [ "${1:-}" = "once" ]; then
    hacer_backup
    exit $?
fi

info "servicio de backup: un dump diario a las $BACKUP_TIME, retencion $KEEP_DAILY diarias y $KEEP_WEEKLY semanales"
while true; do
    espera=$(segundos_hasta)
    info "siguiente backup en ${espera}s"
    sleep "$espera"
    hacer_backup || warn "backup fallido, se reintenta mañana"
    sleep 1
done
