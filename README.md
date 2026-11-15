# portal-pisos

Portal SaaS para gestionar inmuebles en propiedad. Cada usuario registra sus
pisos, los contratos de servicio, los contactos, los inquilinos y contratos de
alquiler, y los gastos e ingresos. Detalle en
[docs/producto/vision.md](docs/producto/vision.md).

![Panel de portal-pisos](public/landing/panel.webp)

## Stack

- Next.js (App Router) con TypeScript y shadcn/ui.
- PostgreSQL con Drizzle ORM.
- Better Auth (registro abierto, Google, verificación de email).
- Docker Compose para desarrollo y despliegue.

Capas y reglas de dependencia: [docs/arquitectura/capas.md](docs/arquitectura/capas.md).

## Cómo arrancar

Necesitas Docker y una copia de `.env.example` como `.env` con tus valores.

```bash
./bin/dev       # app y Postgres en Docker
./bin/migrate   # migraciones (solo en una base nueva)
```

Los comandos de tests, lint y build están en [AGENTS.md](AGENTS.md).

## Más información

- Reglas para agentes y personas: [AGENTS.md](AGENTS.md)
- Documentación: [docs/README.md](docs/README.md)
- Política de seguridad: [SECURITY.md](SECURITY.md)
- Cambios por versión: [CHANGELOG.md](CHANGELOG.md)

## Licencia

Todos los derechos reservados. Ver [LICENSE](LICENSE). Ver el código no da
permiso para usarlo, copiarlo ni redistribuirlo.
