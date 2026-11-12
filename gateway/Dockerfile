# Imagen del gateway (nginx sin root) con su configuracion dentro: el stack de prod no
# necesita el repo en el host. Escucha en 8080 como usuario nginx (uid 101).
# Contexto de build: gateway/. Ver docs/arquitectura/infra.md.
FROM nginxinc/nginx-unprivileged:1.28-alpine

COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY proxy-app.conf /etc/nginx/proxy-app.conf
COPY --chmod=755 30-trusted-proxies.sh /docker-entrypoint.d/30-trusted-proxies.sh
