# Visión del producto

## Qué es

Un SaaS que sustituye al cuaderno donde un propietario apunta todo sobre cada
piso que tiene: la ficha, los contratos de servicio, los contactos útiles, los
inquilinos, lo que el piso cuesta y lo que ingresa.

## Para quién

Para particulares con uno o varios inmuebles, normalmente en alquiler. El
registro es abierto. Cada usuario ve solo sus datos (ADR-0002).

## Qué entra en v1

- **Inmuebles:** dirección, datos registrales (registro, escritura y
  referencia catastral) y notas.
- **Contratos de servicio:** agua, luz, gas, TV, internet, seguro, comunidad y
  otros. De cada uno se guarda:
  - el proveedor y el número de contrato;
  - el titular (propietario, inquilino u otro);
  - los datos de contacto;
  - el importe de referencia;
  - el histórico (baja con fecha y alta de uno nuevo).
- **Agenda de contactos:** butanero, técnicos, administrador de fincas… Es
  común a todos los inmuebles del usuario y cada contacto se vincula a uno o
  varios.
- **Inquilinos y contratos de alquiler:** fechas, renta base, qué suministros
  se repercuten y enlace al contrato firmado.
- **Movimientos (ingresos y gastos):**
  - Llevan una categoría: hay una lista base y el usuario puede añadir las
    suyas.
  - Se pueden duplicar.
  - Los periódicos (comunidad, seguro, IBI, renta) pueden tener una plantilla
    recurrente que los propone en su fecha; el usuario los confirma u omite.
  - El cobro del alquiler tiene una línea para la renta base y otra para cada
    suministro repercutido.
- **Documentos:** solo como enlaces (ADR-0005).
- **Vistas:**
  - resumen por piso;
  - resumen global con comparativa entre pisos;
  - exportación de movimientos a CSV;
  - avisos de vencimiento, solo dentro de la app.
- **Admin de plataforma:** solo ve metadatos de los usuarios (ADR-0002).
- **RGPD:** textos legales (aviso legal, privacidad y cookies técnicas),
  borrado de la cuenta con todos sus datos y exportación de los datos.

El modelo de dominio detallado está en `docs/dominio/`. Mientras F1 no lo
divida en un fichero por entidad, vive en `docs/dominio/borrador-modelo.md`.

## Qué queda fuera de v1

Cada punto será una issue futura:

- subida de ficheros;
- compartir inmuebles y copropiedad;
- modelado del préstamo hipotecario (la hipoteca es un gasto más);
- fiscalidad;
- multimoneda (solo EUR);
- avisos por email;
- suplantación con auditoría.

## Decisiones de producto

- **Pagos (D11):**
  - v1 es gratis.
  - Si más adelante hay suscripción, la factura Vesotel. La pasarela está sin
    decidir.
  - El modelo de datos no debe impedir que existan planes.
- **RGPD (D12):** ver "Qué entra en v1".
  - **Responsable del tratamiento:** Vesotel (decisión del 2026-11-11). Figura
    así en el aviso legal y en la política de privacidad.
  - Los datos fiscales de Vesotel (NIF y domicilio) se piden en la #16.
- **Nombre y dominio (D13):** `portal-pisos` es provisional y el nombre
  comercial sigue abierto (#28).
  - El dominio de v1 es `pisos.vesotel.com` (decisión del 2026-11-12).
  - v1 sale con Gmail SMTP (ADR-0004); el proveedor transaccional es la #27,
    después de v1.
  - El repo se hace público después de v1.
