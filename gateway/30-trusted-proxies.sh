#!/bin/sh
# Genera /etc/nginx/trusted-proxies.conf (un set_real_ip_from por entrada) desde
# GATEWAY_TRUSTED_PROXIES: IPs o CIDR separados por comas o espacios.
set -eu

lista="${GATEWAY_TRUSTED_PROXIES:-}"
salida=/etc/nginx/trusted-proxies.conf
: > "$salida"

for red in $(echo "$lista" | tr ',' ' '); do
    case "$red" in
        *[!0-9a-fA-F:./]*)
            echo "[ERROR] GATEWAY_TRUSTED_PROXIES: entrada no valida '$red'" >&2
            exit 1
            ;;
    esac
    echo "set_real_ip_from $red;" >> "$salida"
done

echo "[INFO] proxies de confianza: $(grep -c . "$salida") entradas"
