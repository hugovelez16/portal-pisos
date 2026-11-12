# ADR-0004: Email

Estado: Aceptada, provisional (2026-11-09)

## Contexto

El email hace falta para la verificación y la recuperación de contraseña. El
usuario ya tiene un SMTP de Gmail con contraseña de aplicación.

## Decisión

- El envío pasa por una interfaz propia, `EmailSender`, con un adaptador SMTP
  (nodemailer).
- Proveedor de v1: SMTP de Gmail con contraseña de aplicación, para dev, la
  beta y la salida de v1 (decisión del 2026-11-12).
- El cambio a un proveedor transaccional con dominio propio (Resend o
  similar) es la #27 y va después de v1. Solo debería cambiar la
  configuración.
- En v1 los avisos de vencimiento solo se muestran dentro de la app: no hay
  emails de aviso ni cron.

## Consecuencias

- Gmail limita el envío a unos 500 correos al día, los envía desde una
  dirección `@gmail.com` y tiene peor entregabilidad. Vale para v1 por su
  volumen bajo, no para crecer: de ahí la #27.
- Los avisos por email quedan como issue futura.
