# Imagen del gateway (nginx) con su configuracion dentro: el stack de prod no necesita
# el repo en el host. Contexto de build: gateway/. Ver docs/arquitectura/infra.md.
FROM nginx:1.27-alpine

COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY proxy-app.conf /etc/nginx/proxy-app.conf
COPY --chmod=755 30-trusted-proxies.sh /docker-entrypoint.d/30-trusted-proxies.sh
