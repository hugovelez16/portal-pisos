#!/bin/sh
# Genera, desde GATEWAY_TRUSTED_PROXIES (IPs o CIDR separados por comas o espacios):
#   trusted-proxies.conf      un set_real_ip_from por entrada (IP real del cliente)
#   trusted-proxies-geo.conf  una linea "<red> 1;" por entrada (bloque geo de la plantilla)
# Se escriben en TRUSTED_PROXIES_DIR (/tmp por defecto): el gateway corre sin root y
# /etc/nginx no es escribible.
set -eu

lista="${GATEWAY_TRUSTED_PROXIES:-}"
dir="${TRUSTED_PROXIES_DIR:-/tmp}"
salida="$dir/trusted-proxies.conf"
salida_geo="$dir/trusted-proxies-geo.conf"
: > "$salida"
: > "$salida_geo"

for red in $(echo "$lista" | tr ',' ' '); do
    case "$red" in
        *[!0-9a-fA-F:./]*)
            echo "[ERROR] GATEWAY_TRUSTED_PROXIES: entrada no valida '$red'" >&2
            exit 1
            ;;
    esac
    echo "set_real_ip_from $red;" >> "$salida"
    echo "$red 1;" >> "$salida_geo"
done

echo "[INFO] proxies de confianza: $(grep -c . "$salida") entradas"
