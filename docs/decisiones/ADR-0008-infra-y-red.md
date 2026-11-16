# ADR-0008: Infraestructura y red

Estado: Aceptada (2026-11-09)

## Contexto

El usuario ya tiene un host en su red local gestionado con Komodo, Nginx Proxy
Manager (NPM) y un VPS con Nginx que hace de pasarela desde internet.

## Decisión

- **Entornos:** un solo host con dos stacks de Komodo:
  - `portal-pisos-dev`, que despliega `develop`;
  - `portal-pisos-prod`, que despliega `main`.

  Cada stack tiene su propio Postgres.
- **Red:** el tráfico entra por el VPS (Nginx), pasa a NPM y llega al
  `gateway` (nginx del compose), que reparte hacia la app.
- El `gateway` es la única entrada del stack:
  - expone un solo puerto;
  - aplica cabeceras de seguridad;
  - aplica rate limit en `/api/auth`.
- La IP real del cliente viaja en `X-Forwarded-For` por toda la cadena.
- **Imágenes:**
  - Se publican en GHCR. Son privadas porque el repo es privado.
  - Komodo hace pull con un token `read:packages`.
- El despliegue se dispara con un webhook a Komodo firmado con HMAC, como en
  `microapp-template` y `saas-ski-portal`.

## Consecuencias

- Dev y prod comparten máquina: si cae el host, caen los dos entornos.
- Hay que configurar la confianza de `X-Forwarded-For` en el gateway para que
  el rate limit no use la IP de NPM.
- El rate limit del gateway solo cubre `/api/auth`. Las acciones de servidor
  públicas que envían correo hacen POST a páginas (sin ruta fija), así que su
  límite por IP (R-USR-68, #241) lo aplica la app con la IP de `X-Forwarded-For`
  que fija el gateway. Es en memoria: se reinicia con cada despliegue.
- Los contenedores del stack de prod se endurecen (#117): el gateway usa
  `nginx-unprivileged` y el backup corre sin root; app, gateway y backup van con
  `read_only: true`, `cap_drop: [ALL]` y `no-new-privileges`. El gateway solo
  respeta `X-Forwarded-Proto` si la conexión viene de un proxy de confianza y su
  IP de publicación se fija con `APP_BIND`.
- Las Actions de un repo privado tienen 2000 min/mes gratis. Se gastaron al
  90 % (#221), así que los workflows corren en un runner autoalojado
  (`gh-runner-01`, VM en Proxmox con 2 instancias y etiquetas
  `self-hosted,linux,x64,portal-pisos`), con `runs-on: [self-hosted,
  portal-pisos]`. Los checks siguen siendo los mismos (ADR-0006); solo cambia
  dónde corren. Detalle en `docs/arquitectura/infra.md`.
- El repo debe seguir siendo privado mientras use un runner autoalojado.
- Si cae la VM del runner, no hay CI ni despliegues hasta recuperarla.
