# ADR-0004: Email

Estado: Aceptada, provisional (2026-11-09)

## Contexto

El email hace falta para la verificación y la recuperación de contraseña. El
usuario ya tiene un SMTP de Gmail con contraseña de aplicación.

## Decisión

- El envío pasa por una interfaz propia, `EmailSender`, con un adaptador SMTP
  (nodemailer).
- Proveedor provisional: SMTP de Gmail con contraseña de aplicación, para dev
  y para la beta.
- Antes del lanzamiento público se cambia a un proveedor transaccional con
  dominio propio (Resend o similar). Es una issue futura y solo debería cambiar
  la configuración.
- En v1 los avisos de vencimiento solo se muestran dentro de la app: no hay
  emails de aviso ni cron.

## Consecuencias

- Gmail limita el envío a unos 500 correos al día, los envía desde una
  dirección `@gmail.com` y tiene peor entregabilidad. No vale para el
  lanzamiento público.
- Los avisos por email quedan como issue futura.
