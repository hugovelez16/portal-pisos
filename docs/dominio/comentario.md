# Comentario (`feedback`)

Estado: reglas de F5 (issue #145). Sale de la decisión del usuario
(2026-11-12): los usuarios reportan fallos y proponen mejoras desde la app, y
el admin los ve en `/admin`. No se envía email.

Un comentario es un mensaje que un usuario deja al equipo: un fallo que
encontró o una mejora que propone. Lo guarda el servidor con el contexto en
que se escribió y solo lo lee el admin.

## Campos

| Campo | Código | Tipo | Obligatorio | Nota |
|---|---|---|---|---|
| Identificador | `id` | identificador | Sí | Lo asigna el sistema |
| Usuario | `owner_id` | referencia a `user` | Sí | Sale de la sesión, nunca del cliente |
| Tipo | `kind` | `bug` o `improvement` | Sí | Fallo o mejora |
| Sección | `section` | valor de R-COM-02 | Solo si `kind` = `bug` | Con `improvement` queda vacía |
| Texto | `message` | texto | Sí | R-COM-03 |
| Versión de la app | `appVersion` | texto | Sí | Valor de `APP_VERSION`, o `dev` |
| Ruta | `path` | texto | Sí | Ruta desde la que se abrió el formulario |
| Fecha de creación | `createdAt` | fecha y hora | Sí | Lo asigna el sistema |
| Revisado | `reviewedAt` | fecha y hora | No | Con valor: el admin lo marcó como revisado |

## Reglas

- **R-COM-01.** El tipo es `bug` (fallo) o `improvement` (mejora). Cualquier
  otro valor se rechaza.
- **R-COM-02.** Con tipo `bug` la sección es obligatoria y es una de:
  `panel` (Panel), `properties` (Inmuebles), `transactions` (Movimientos),
  `summary` (Resumen), `tenants` (Inquilinos y alquiler),
  `service_contracts` (Contratos de servicio), `contacts` (Contactos),
  `settings` (Ajustes y cuenta), `access` (Acceso: login, registro y
  verificación) o `general` (Genérico: no es de una sección concreta). Con
  tipo `improvement` no se pide sección y no se guarda.
- **R-COM-03.** El texto es obligatorio, se guarda sin espacios al principio
  ni al final y tiene de 10 a 2000 caracteres (contados ya recortado).
- **R-COM-04.** Al enviar se guardan el usuario de la sesión, el tipo, la
  sección, el texto, la versión (`APP_VERSION`, o `dev` si no está definida),
  la ruta desde la que se abrió el formulario y la fecha.
- **R-COM-05.** La sección que viene marcada por defecto sale de la ruta
  desde la que se abrió el formulario: `/panel` es `panel`, `/inmuebles` es
  `properties`, `/movimientos` es `transactions`, `/resumen` es `summary`,
  `/inquilinos` es `tenants`, `/contactos` es `contacts`, `/ajustes` es
  `settings`, `/login`, `/registro` y `/verificar` son `access`, y cualquier
  otra ruta es `general`. Las subrutas siguen a su ruta base. El usuario puede
  cambiarla.
- **R-COM-06.** Cada usuario envía como máximo 10 comentarios por hora: si en
  los 60 minutos anteriores ya envió 10, se rechaza el nuevo con un mensaje y
  no se guarda.
- **R-COM-07.** El usuario no ve, edita ni borra los comentarios que envió.
- **R-COM-08.** Solo el admin lista los comentarios y los marca como
  revisados. La lista va de más nuevo a más antiguo, con el email del usuario,
  y se filtra por tipo y por sección. La autorización pasa por
  `src/domain/policies.ts` (`canManageFeedback`). Es la única excepción a
  R-USR-15: el admin lee el texto de los comentarios, no el resto del
  contenido.
- **R-COM-09.** Marcar como revisado fija `reviewedAt` al momento actual. Si
  ya estaba revisado, no cambia la fecha.
- **R-COM-10.** Los comentarios de una cuenta se borran con la cuenta
  (R-USR-25), tanto en la eliminación inmediata como en la purga a 30 días.
- **R-COM-11.** La ruta se guarda recortada a 200 caracteres y solo si
  empieza por `/`; si no, se guarda `/`.

## Casos límite

| Caso | Resultado | Regla |
|---|---|---|
| Fallo sin sección | Se rechaza | R-COM-02 |
| Mejora con sección enviada | Se guarda sin sección | R-COM-02 |
| Sección `cocina` | Se rechaza | R-COM-02 |
| Texto de 9 caracteres, o de 9 más espacios | Se rechaza | R-COM-03 |
| Texto de 10 caracteres entre espacios | Se acepta, recortado | R-COM-03 |
| Texto de 2001 caracteres | Se rechaza | R-COM-03 |
| Undécimo comentario en una hora | Se rechaza | R-COM-06 |
| Comentario número 10 | Se acepta | R-COM-06 |
| Usuario normal pide la lista | Acceso denegado | R-COM-08 |
| Ruta `//evil.com` o `http://x` | Se guarda `/` | R-COM-11 |
| Se elimina la cuenta | Sus comentarios se borran | R-COM-10 |

## Permisos

| Acción | Autor | Otro usuario | Admin |
|---|---|---|---|
| Enviar un comentario | Sí | Sí, el suyo | Sí, el suyo |
| Ver, editar o borrar el suyo | No | No | No |
| Listar los de todos | No | No | Sí |
| Marcar como revisado | No | No | Sí |

## Fuera de alcance

Email de aviso al admin, respuestas al usuario, adjuntar capturas y exportar
comentarios.
