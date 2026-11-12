# ADR-0003: Autenticación

Estado: Aceptada (2026-11-09)

## Contexto

Al haber registro abierto, se necesita un alta con un email verificado y una
forma de recuperar el acceso.

## Decisión

- Better Auth con:
  - email y contraseña, con verificación de email y recuperación de
    contraseña;
  - Google OAuth.
- Se aplica un rate limit al login en el gateway (ADR-0008).

## Consecuencias

- Hace falta un proveedor de email desde el primer día (ADR-0004).
- Hay que crear credenciales OAuth en Google Cloud, con los orígenes de dev y
  de prod.
- Passkeys y magic link quedan fuera de v1.
