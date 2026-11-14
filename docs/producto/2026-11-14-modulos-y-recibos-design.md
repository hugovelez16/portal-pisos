# Diseño: sistema de módulos y módulo de recibos

Fecha: 2026-11-14. Estado: pendiente de revisión del usuario (#202).

## Objetivo

- Añadir funciones opcionales que cada usuario activa si las necesita, para
  no recargar la app con opciones que no usa.
- Todos los módulos son gratis por ahora. El modelo deja marcar un módulo
  como de pago más adelante, sin rehacer nada (D11 en
  [vision.md](vision.md#decisiones-de-producto)).
- El primer módulo es **Recibos**, con dos modalidades:
  - **informal**: justificante rápido que no se guarda;
  - **formal**: recibo numerado que queda guardado.

## Lo que dijo el usuario y lo que se asume

Dicho por el usuario:

- Los módulos son opcionales y gratis por ahora.
- El catálogo vive en la base de datos y se administra desde Administración
  (enfoque B).
- Un recibo informal no se guarda: genera una hoja pequeña (A7) para
  imprimir o guardar como PDF.
- Un recibo formal es completo: se guarda, con número y con los datos de
  quien cobra y de quien paga.
- Los datos del recibo salen de un cobro y se pueden retocar antes de
  emitirlo.

Supuestos de este diseño, que el usuario puede corregir al revisar:

- Al desactivar un módulo, sus datos se conservan y solo se ocultan.
- Un recibo formal emitido no se edita ni se borra; si hay un error, se anula.
- El PDF sale de la impresión del navegador ("Guardar como PDF"), sin
  librerías nuevas.

## Parte 1: sistema de módulos

### Enfoques valorados

| Enfoque | Resultado |
|---|---|
| A. Catálogo en código y activación en la base de datos | Descartado: cambiar la visibilidad exige desplegar |
| B. Catálogo en la base de datos, administrado desde Administración | **Elegido** |
| C. Feature flags de PostHog | Descartado: ata el producto a la analítica y los adblockers lo rompen |

### Datos

Tabla `module`: el catálogo. No tiene `owner_id` porque es global.

| Campo | Tipo | Nota |
|---|---|---|
| `code` | texto, clave | Une la fila con el código, por ejemplo `recibos` |
| `name` | texto | Nombre visible |
| `description` | texto | Texto de la tarjeta del catálogo |
| `status` | `available`, `beta`, `hidden` o `disabled` | Ver la tabla de estados |
| `pricing` | `free` | Solo `free` por ahora (D11) |
| `sortOrder` | entero | Orden en el catálogo |

Tabla `user_module`: qué tiene activado cada usuario.

| Campo | Tipo | Nota |
|---|---|---|
| `owner_id` | referencia a `user` | ADR-0002 |
| `module_code` | referencia a `module.code` | |
| `enabled` | booleano | `false` si está desactivado, pero se conservan sus datos |
| `betaGranted` | booleano | Invitación del admin a un módulo `beta` |
| `enabledAt` | fecha y hora | |

Clave única: (`owner_id`, `module_code`).

### Estados

| `status` | Quién lo ve en el catálogo | Quién lo puede usar |
|---|---|---|
| `available` | Todos | Quien lo active |
| `beta` | Las cuentas invitadas y el admin | Las cuentas invitadas que lo activen |
| `hidden` | Solo el admin | Solo el admin |
| `disabled` | Nadie | Nadie, aunque lo tuviera activo |

### Relación entre la base de datos y el código

- Cada módulo vive en `src/modules/<code>/`.
- `src/modules/registry.ts` relaciona cada `code` con su implementación:
  - entradas de menú;
  - botones en otras pantallas, por ejemplo "Generar recibo" en el cobro;
  - secciones de Ajustes;
  - textos de la ayuda por página (#190) y pasos del tutorial (#189).
- La migración del módulo inserta su fila en `module` con `status` =
  `hidden`. El admin lo prueba y lo publica cambiando el estado, sin
  desplegar.
- Si hay una fila sin código en el registro, el módulo no se muestra. Si hay
  código sin fila, el módulo no está disponible.

### Pantallas

- **Catálogo** (`/modulos`), con entrada en el menú lateral:
  - una tarjeta por cada módulo visible para el usuario;
  - en cada tarjeta, el botón Activar o Desactivar y la etiqueta "Beta" si
    lo es;
  - al desactivar, un aviso: los datos se conservan.
- **Administración**, pestaña "Módulos":
  - editar el estado, el nombre, la descripción y el orden;
  - ver cuántas cuentas tienen activo cada módulo;
  - en los `beta`, invitar o quitar cuentas.

### Control de acceso

- `requireModule(session, code)` en el servidor, dentro de
  `src/server/auth/`. Va en cada ruta y en cada acción de un módulo.
  Responde 404 en estos casos:
  - el módulo está `disabled`;
  - el usuario no tiene acceso por el estado;
  - el usuario no lo tiene activo.
- En el cliente, `isModuleEnabled` solo decide qué se muestra. No es una
  barrera de seguridad.
- `user_module` y las tablas de cada módulo filtran por el `owner_id` de la
  sesión (ADR-0002).
- Editar el catálogo y las invitaciones a betas es solo para el admin y pasa
  por `src/server/auth/authorization.ts`.

### Documentación

- Reglas nuevas en `docs/dominio/modulo.md`, con IDs `R-MOD-xx`.
- Decisión del enfoque B en `docs/decisiones/ADR-0011-modulos.md`.

## Parte 2: módulo Recibos (`code` = `recibos`)

Las reglas van en `docs/dominio/recibo.md` con IDs `R-RCB-xx`, porque
`R-REC` ya lo usan los recurrentes.

### Entrada

- **Desde un cobro:** el botón "Generar recibo" en el detalle del cobro
  (#196) ofrece "Informal" o "Formal". El formulario sale relleno así:
  - la fecha del cobro;
  - el importe total;
  - el asunto, a partir de las líneas: "Renta noviembre 2026 + agua
    repercutida";
  - todos los inquilinos del contrato como pagadores (#188);
  - el nombre del usuario como quien cobra;
  - la dirección del inmueble.
- **En blanco:** desde el menú "Recibos", con el formulario vacío.
- En los dos casos, todo se puede retocar antes de imprimir o de emitir.

### Recibo informal

- **No se guarda nada**: no hay tabla ni numeración.
- **Campos:** fecha, importe, asunto, quién paga y quién cobra.
- **Hoja:** A7 (74 × 105 mm) con `@page { size: A7 }` y un recuadro para la
  firma.
- Se imprime o se guarda como PDF desde el diálogo de impresión del
  navegador.

### Recibo formal

**Datos de quien cobra.** Con el módulo activo, Ajustes tiene la sección
"Datos para recibos": nombre o razón social, NIF y domicilio. Si faltan, no
se puede emitir un recibo formal y se avisa con un enlace a Ajustes.

**Tabla `receipt`.**

| Campo | Tipo | Nota |
|---|---|---|
| `owner_id` | referencia a `user` | ADR-0002 |
| `number` | entero | Correlativo por usuario; se muestra como `R-0001` |
| `issueDate` | fecha | Fecha de emisión |
| `period` | texto | A qué corresponde, por ejemplo "Noviembre 2026" |
| `amount` | céntimos | Mayor que 0, como R-MOV-07 |
| `concept` | texto | |
| `payerNames`, `payerIds` | texto | Copia de los nombres y NIF de los pagadores al emitir |
| `issuerName`, `issuerId`, `issuerAddress` | texto | Copia de los datos para recibos al emitir |
| `propertyAddress` | texto | Copia de la dirección del inmueble al emitir |
| `transactionId` | referencia a `transaction`, opcional | Si se borra el cobro, pasa a vacío |
| `voidedAt` | fecha y hora, opcional | Si tiene valor, el recibo está anulado |

Clave única: (`owner_id`, `number`).

**Reglas del recibo formal.**

- La numeración se asigna en la misma transacción que el alta, como el
  número siguiente del usuario, sin huecos.
- Los datos se copian al emitir. Si después cambian el inquilino o el
  inmueble, el recibo emitido no cambia.
- Un recibo emitido no se edita ni se borra. Se puede anular: conserva su
  número y se marca "Anulado".
- **Hoja:** A4 con estos elementos:
  - número, fecha y periodo;
  - "Recibí de [pagadores] la cantidad de 800,00 EUR (ochocientos euros)";
  - el concepto y el inmueble;
  - los datos de quien cobra;
  - un recuadro para la firma.
- **Pantallas:**
  - `/recibos`: lista con número, fecha, pagador, importe y estado, y
    filtro por inmueble;
  - `/recibos/[id]`: el recibo, con los botones Imprimir y Anular;
  - en el detalle del cobro, enlaces a sus recibos formales.

## Errores y casos límite

| Caso | Resultado |
|---|---|
| Ruta de `recibos` con el módulo inactivo o `disabled` | 404 |
| Recibo formal sin datos para recibos | No se emite; aviso con enlace a Ajustes |
| Recibo de otro usuario | 404 (ADR-0002) |
| Dos emisiones a la vez | Números distintos y correlativos, sin duplicados |
| Se borra el cobro de un recibo formal | El recibo se conserva; `transactionId` pasa a vacío |
| Se desactiva el módulo y se vuelve a activar | Los recibos formales siguen ahí |
| Anular un recibo ya anulado | No cambia nada |

## Tests

- Unitarios:
  - acceso a un módulo según cada estado y si el usuario lo tiene activo;
  - numeración de los recibos formales;
  - importe en letra;
  - asunto propuesto a partir de las líneas del cobro.
- Integración: `requireModule` y el aislamiento por `owner_id` en
  `user_module` y en `receipt`.
- E2E:
  - activar Recibos desde el catálogo;
  - generar un recibo informal desde un cobro;
  - emitir y anular un recibo formal;
  - ver el 404 con el módulo desactivado.

## Plan de entrega

Cada punto es una issue y un PR, en este orden:

1. Reglas `R-MOD` y `R-RCB` en `docs/dominio/`, y ADR-0011.
2. Sistema de módulos: tablas, registro, `requireModule`, catálogo y pestaña
   de Administración. Sin ningún módulo publicado todavía.
3. Recibos informal: alta del módulo, botón en el cobro y hoja A7.
4. Recibos formal: datos para recibos, tabla `receipt`, numeración, lista,
   anulación y hoja A4.

## Fuera de alcance

- Cobrar por módulos, planes y pasarela (#30).
- Enviar recibos por email.
- Subir recibos firmados (#19).
- Otros módulos.
