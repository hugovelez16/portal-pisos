# Infraestructura

Las decisiones están en ADR-0007, ADR-0008 y ADR-0009. Esto se monta en F3
(stacks y workflows) y en F5 (backups).

## Cadena de red

```text
Internet
  |  dominio -> IP pública del VPS
  v
VPS (Nginx, pasarela hacia la red local)
  |
  v
Nginx Proxy Manager (red local, TLS / hosts)
  |
  v
gateway (nginx del compose, único puerto expuesto del stack)
  |  cabeceras de seguridad, rate limit en /api/auth, X-Forwarded-For
  v
app (Next.js standalone) ---> postgres (red interna del compose)
```

## Stacks de Komodo (mismo host)

| Stack | Rama | Imagen | Despliegue |
|---|---|---|---|
| `portal-pisos-dev` | `develop` | `ghcr.io/hugovelez16/portal-pisos/app:X.Y.Z-dev.N` | Webhook HMAC desde `deploy-dev` |
| `portal-pisos-prod` | `main` | `ghcr.io/hugovelez16/portal-pisos/app:vX.Y.Z` y `latest` | Webhook HMAC desde `deploy-prod` |

Cada stack lleva su propio Postgres, un servicio `migrate` de un solo uso (la
imagen tools) y `gateway`. Komodo hace pull de GHCR con un token que tiene el
permiso `read:packages`.

## Backups (solo prod)

- Un contenedor hace `pg_dump` cada día.
- Retención: 7 copias diarias y 4 semanales.
- Destino: carpeta del NAS montada por NFS en el host.
- La restauración se documenta y se prueba antes de la release v1.
