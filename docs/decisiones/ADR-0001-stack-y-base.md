# ADR-0001: Stack y base de código

Estado: Aceptada (2026-11-09)

## Contexto

La aplicación es un CRUD con autenticación, Postgres y despliegue en Komodo.
Ya existe `hugovelez16/microapp-template`, que es genérica, tiene versiones
fijadas, capas separadas, CI con Postgres real y despliegue en GHCR + Komodo.

## Decisión

- Next.js fullstack: App Router y server actions. El "back" es la capa
  `src/domain` (pura) más `src/server`. No hay una API separada.
- Drizzle ORM, PostgreSQL 16, Better Auth, Zod, Vitest y Playwright, con las
  versiones de la template.
- La template no se usa como template de GitHub. Su base se copia en un PR de
  bootstrap en F3, después de cerrar el dominio (F1) y el diseño (F2).
- La UI usa shadcn/ui (Radix + Tailwind 4) en lugar de los componentes propios
  de la template.

## Consecuencias

- Hay un único servicio de aplicación que desplegar, lo que simplifica el CI y
  la infraestructura.
- Si en el futuro hace falta una API pública para otros clientes, habrá que
  extraerla. Hoy no se necesita.
- En el bootstrap hay que adaptar la template:
  - activar el registro (ADR-0002);
  - añadir un gateway (ADR-0008);
  - añadir los workflows de `develop` (ADR-0007);
  - añadir shadcn.
