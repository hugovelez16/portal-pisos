# Infraestructura

Las decisiones están en ADR-0007, ADR-0008 y ADR-0009. Esto se monta en F3
(stacks y workflows) y en F5 (backups).

## Cadena de red

```text
Internet
  |  dominio -> IP pública del VPS
  v
VPS (Nginx, pasarela hacia la red local)
  |  X-Real-IP, X-Forwarded-For, X-Forwarded-Proto https
  |  proxy_pass http://127.0.0.1:9010
  v
túnel SSH inverso (el puerto 9010 del VPS llega a la red local)
  v
Nginx Proxy Manager (red local, 10.192.168.107; el puerto 81 es su panel)
  v
gateway (nginx del compose, único puerto expuesto del stack)
  |  cabeceras de seguridad, rate limit en /api/auth, X-Forwarded-For
  v
app (Next.js standalone) ---> postgres (red interna del compose)
```

## Gateway y proxies de confianza

El `gateway` publica en el host solo `APP_PORT` (3000 por defecto). La app y
Postgres no publican puertos: el resto del stack es accesible únicamente por la
red interna del compose.

La IP real del cliente la pone el Nginx del VPS (`$remote_addr`) y la añade a
`X-Forwarded-For` con `$proxy_add_x_forwarded_for`. El gateway usa
`real_ip_header X-Forwarded-For` y `real_ip_recursive on`: recorre la cadena de
derecha a izquierda, salta los proxies de confianza y se queda con la primera
IP que no lo es. Sin esa confianza, el rate limit contaría la IP de NPM.

Proxies de confianza (`set_real_ip_from`):

| Proxy | Valor |
|---|---|
| NPM | `10.192.168.107/32` |
| Extremo del túnel SSH | `127.0.0.0/8` |
| Red Docker del compose | `172.16.0.0/12` |

La lista se ajusta con `GATEWAY_TRUSTED_PROXIES` (IPs o CIDR separados por
espacios o comas). Si se define, sustituye a la lista por defecto entera. Con
podman la red del compose suele ser `10.89.0.0/16`: añádela.

Otras reglas del gateway:

- Hacia la app envía `X-Forwarded-For` con la IP real ya validada, no con lo que
  trajera el cliente.
- Rate limit en `/api/auth`: 30 peticiones por minuto y IP, con ráfaga de 10;
  responde 429 al superarlo.
- Cabeceras: HSTS, `X-Content-Type-Options`, `Referrer-Policy`,
  `X-Frame-Options: DENY` y CSP `frame-ancestors 'none'`.
- Respeta `Upgrade` y `Connection` (WebSockets) y admite cuerpos de hasta 10 MB.
- En local no se publica Postgres: para consultarlo usa
  `docker compose -f docker-compose.dev.yml exec postgres psql`. Para el e2e
  desde el host, publica el puerto con un fichero de override de compose que
  no se versiona.

## Stacks de Komodo (mismo host)

| Stack | Rama | Imagen | Despliegue |
|---|---|---|---|
| `portal-pisos-dev` | `develop` | `ghcr.io/hugovelez16/portal-pisos/app:X.Y.Z-dev.N` | Webhook HMAC desde `deploy-dev` |
| `portal-pisos-prod` | `main` | `ghcr.io/hugovelez16/portal-pisos/app:vX.Y.Z` y `latest` | Webhook HMAC desde `deploy-prod` |

Cada stack lleva su propio Postgres, un servicio `migrate` de un solo uso (la
imagen tools) y `gateway`. Komodo hace pull de GHCR con un token que tiene el
permiso `read:packages`.

## Workflows de deploy

| Workflow | Disparo | Versión | Imágenes | Tag git |
|---|---|---|---|---|
| `deploy-dev` | push a `develop` | `X.Y.Z-dev.<run_number>` | `app:X.Y.Z-dev.N` y `app-tools:X.Y.Z-dev.N` | `vX.Y.Z-dev.N` |
| `deploy-prod` | push a `main` | `X.Y.Z` | `app:vX.Y.Z` y `latest`, `app-tools:vX.Y.Z` y `latest` | `vX.Y.Z` |

`X.Y.Z` sale de `package.json` (ADR-0007) y los workflows no lo modifican. Las
imágenes viven bajo `ghcr.io/hugovelez16/portal-pisos/`. Cada workflow, tras
publicar y etiquetar, llama al webhook de Komodo firmado con HMAC SHA-256 en
`X-Hub-Signature-256`, con el cuerpo `{"ref":"refs/heads/<rama>"}`.

### Secretos del repositorio

Se dan de alta en Settings > Secrets and variables > Actions. Los valores no se
versionan.

| Secreto | Uso |
|---|---|
| `KOMODO_WEBHOOK_URL_DEV` | URL del webhook de despliegue del stack `portal-pisos-dev` |
| `KOMODO_WEBHOOK_URL_PROD` | URL del webhook de despliegue del stack `portal-pisos-prod` |
| `KOMODO_WEBHOOK_SECRET` | Secreto HMAC configurado en Komodo para validar el webhook |

`GITHUB_TOKEN` lo da Actions y publica en GHCR y crea el tag. Si faltan la URL
o el secreto de Komodo, el paso del webhook se omite con un aviso `[WARNING]` y
el workflow no falla: el alta de los stacks en Komodo es del usuario.

## Backups (solo prod)

- Un contenedor hace `pg_dump` cada día.
- Retención: 7 copias diarias y 4 semanales.
- Destino: carpeta del NAS montada por NFS en el host.
- La restauración se documenta y se prueba antes de la release v1.
