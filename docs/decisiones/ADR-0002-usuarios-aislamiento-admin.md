# ADR-0002: Usuarios, aislamiento y admin

Estado: Aceptada (2026-11-09)

## Contexto

Es un SaaS con registro abierto. Cada usuario guarda datos de terceros (DNI y
contacto de sus inquilinos). En v1 no hay copropiedad.

## Decisión

- Registro abierto. Se cambia el `disableSignUp` de la template.
- **Aislamiento por usuario:** cada agregado tiene `owner_id`, y toda consulta
  o mutación filtra por el usuario de la sesión. Si falta el filtro, es un
  fallo bloqueante en la revisión.
- Roles: `user` y `admin`, con el plugin `admin` de Better Auth.
- Panel `/admin`:
  - Solo muestra metadatos del usuario: email, fecha de alta, si está
    verificado, último acceso, nº de pisos y nº de movimientos.
  - Acciones: banear o desbanear, cerrar sesiones y borrar la cuenta.
  - El admin NO ve contenido (pisos, inquilinos, importes) y NO puede
    suplantar a un usuario.
- Métricas de admin: contadores SQL de usuarios totales, altas por semana,
  usuarios activos y pisos totales.

## Autorización

Decisión del 2026-11-10.

- **Sin RBAC genérico en v1.** No hay tablas de roles ni de permisos. Hay dos
  roles de plataforma, `user` y `admin`, gestionados con el plugin `admin` de
  Better Auth. Los admins se definen con `ADMIN_EMAILS` (R-USR-35).
- **Capa de políticas única desde F3.** Toda comprobación de autorización
  (dueño por `owner_id` o admin) pasa por un único módulo del backend. Los
  handlers no comparan roles ni `owner_id` por su cuenta. Los tests de
  aislamiento (AGENTS.md, regla 7) ejercitan esa capa.
- **Compartir inmuebles (#20), más adelante.** Se hará con permisos por
  recurso, por ejemplo `property_members(property_id, user_id, role)` con
  `owner`, `editor` y `viewer`, no con RBAC global. Solo se cambia la capa de
  políticas.
- **Cuándo revisar la decisión.** Si aparecen perfiles de cliente con
  capacidades distintas (gestoría, administrador de fincas, soporte con
  permisos parciales) o planes de pago con funciones restringidas.

## Consecuencias

- La política de privacidad puede afirmar que el operador no accede al
  contenido.
- El soporte no puede ver lo que ve el usuario. La suplantación con auditoría
  queda como issue futura.
- Compartir inmuebles o la copropiedad exigirán cambiar el modelo de acceso
  (issue futura).
