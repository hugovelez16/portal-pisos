# Política de seguridad

## Versiones con soporte

Solo recibe parches de seguridad la última versión publicada desde `main`
(etiquetas `vX.Y.Z`). Las versiones `X.Y.Z-dev.N` son de desarrollo.

## Cómo reportar una vulnerabilidad

No abras una issue pública ni un PR con los detalles.

Escribe a **<hola@vesotel.com>** con el asunto `[seguridad] portal-pisos` e
incluye:

- qué componente está afectado (app, gateway, imágenes, workflows);
- los pasos para reproducirlo o una prueba de concepto;
- el impacto que ves (por ejemplo, acceso a datos de otro usuario);
- si quieres que te citemos al publicar el arreglo.

También puedes usar el aviso privado de GitHub ("Report a vulnerability" en la
pestaña Security) si está activado en el repositorio.

## Qué esperar

- Acuse de recibo en un plazo de 5 días laborables.
- Una primera valoración (si se acepta y con qué severidad) en 15 días.
- Te avisaremos cuando el arreglo esté desplegado. Pedimos no publicar
  detalles hasta entonces o hasta 90 días después del reporte, lo que llegue
  antes.

## Alcance

Entra el código de este repositorio y las imágenes publicadas en
`ghcr.io/hugovelez16/portal-pisos/`. No entran los servicios de terceros
(GitHub, Google, el proveedor de alojamiento) ni las pruebas de denegación de
servicio, ingeniería social o acceso físico.
