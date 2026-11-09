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

## Consecuencias

- La política de privacidad puede afirmar que el operador no accede al
  contenido.
- El soporte no puede ver lo que ve el usuario. La suplantación con auditoría
  queda como issue futura.
- Compartir inmuebles o la copropiedad exigirán cambiar el modelo de acceso
  (issue futura).
