# Usuario, admin y RGPD (`user`)

Estado: reglas de F1 (issue #7). Sale de ADR-0002, ADR-0003, ADR-0004, de la
decisión D12 de `docs/producto/vision.md` y de la respuesta del usuario a
P-INM-6 (2026-11-10). Las dudas sin decidir están en
`docs/preguntas-abiertas.md` como P-USR-1 a P-USR-8.

Un usuario es la cuenta de una persona en la app. Es el dueño (`owner`) de
todos sus datos: inmuebles (`Property`), contratos de servicio
(`ServiceContract`), contactos (`Contact`), inquilinos (`Tenant`), contratos
de alquiler (`Lease`), movimientos (`Transaction`) y categorías propias
(`Category`). La cuenta la gestiona Better Auth con el plugin `admin`.

## Campos

| Campo | Código | Tipo | Obligatorio | Nota |
|---|---|---|---|---|
| Identificador | `id` | identificador | Sí | Lo asigna el sistema; es el `owner_id` de sus datos |
| Nombre | `name` | texto | Sí | Nombre visible en la app |
| Email | `email` | texto | Sí | Único entre todas las cuentas |
| Email verificado | `emailVerified` | sí o no | Sí | Lo marca el sistema |
| Rol | `role` | `user` o `admin` | Sí | Por defecto `user` |
| Bloqueado | `banned` | sí o no | Sí | Por defecto no |
| Motivo del bloqueo | `banReason` | texto | No | Solo lo ve el admin |
| Fecha de alta | `createdAt` | fecha y hora | Sí | Lo asigna el sistema |

- La contraseña y las cuentas de Google viven en las tablas de Better Auth,
  no en estos campos. La contraseña nunca se guarda en claro.
- El último acceso, el número de pisos y el número de movimientos del panel
  `/admin` se calculan; no son campos del usuario.

## Reglas

Cada regla es una frase verificable. El código y los tests citan su ID.

### Registro y acceso

- **R-USR-01.** El registro es abierto: cualquier persona puede crear una
  cuenta con email y contraseña o con Google (ADR-0002, ADR-0003).
- **R-USR-02.** El `email` es único entre todas las cuentas, sin distinguir
  mayúsculas de minúsculas; un alta con un email ya registrado se rechaza.
- **R-USR-03.** El `email` se guarda en minúsculas y sin espacios al principio
  ni al final.
- **R-USR-04.** Una cuenta creada con email y contraseña nace con
  `emailVerified` en no y recibe un email de verificación (ADR-0003, ADR-0004).
- **R-USR-05.** Una cuenta con `emailVerified` en no no puede iniciar sesión
  ni acceder a sus datos hasta verificar el email.
- **R-USR-06.** Una cuenta creada con Google nace con `emailVerified` en sí.
- **R-USR-07.** El usuario puede pedir la recuperación de contraseña con su
  email; la respuesta es la misma exista o no la cuenta.
- **R-USR-08.** El login se rechaza con el mismo mensaje si el email no existe
  o si la contraseña no coincide.
- **R-USR-09.** El login tiene rate limit en el gateway (ADR-0003, ADR-0008).

### Roles

- **R-USR-10.** Toda cuenta nueva tiene `role` = `user`; el valor que llegue
  en la petición de alta se ignora.
- **R-USR-11.** Un usuario no puede cambiar su propio `role` ni el de otra
  cuenta.
- **R-USR-12.** Un `admin` es también un usuario: es dueño de sus propios
  datos y les aplican las mismas reglas que a cualquier usuario.

### Aislamiento

- **R-USR-13.** Toda consulta o mutación de datos de usuario filtra por el
  `owner_id` igual al `id` del usuario de la sesión (ADR-0002).
- **R-USR-14.** Los datos de otro usuario se tratan como inexistentes: la
  operación falla igual que con un `id` que no existe.
- **R-USR-15.** Ningún rol, tampoco `admin`, puede leer ni modificar el
  contenido de otro usuario (inmuebles, contactos, inquilinos, contratos,
  importes) ni suplantarlo (ADR-0002).

### Panel de admin

- **R-USR-16.** Solo una cuenta con `role` = `admin` accede a `/admin`; el
  resto recibe un error de acceso denegado.
- **R-USR-17.** El panel muestra de cada usuario solo: `email`, `createdAt`,
  `emailVerified`, último acceso, número de inmuebles y número de movimientos.
- **R-USR-18.** Las métricas del panel son contadores agregados: usuarios
  totales, altas por semana, usuarios activos e inmuebles totales.
- **R-USR-19.** Las acciones del admin sobre otra cuenta son solo: bloquear,
  desbloquear, cerrar sus sesiones y eliminarla (ADR-0002, P-INM-6).

### Bloqueo

- **R-USR-20.** Bloquear una cuenta pone `banned` en sí y cierra todas sus
  sesiones abiertas.
- **R-USR-21.** Una cuenta bloqueada no puede iniciar sesión por ningún
  método (contraseña o Google).
- **R-USR-22.** Bloquear no borra ni modifica ningún dato de la cuenta
  (R-INM-27).
- **R-USR-23.** Desbloquear pone `banned` en no y borra `banReason`; el
  usuario vuelve a acceder con todos sus datos.

### Eliminación de la cuenta

- **R-USR-24.** El usuario puede eliminar su propia cuenta desde la app
  (D12), y el admin puede eliminar cualquier cuenta desde `/admin` (P-INM-6).
- **R-USR-25.** Eliminar una cuenta borra la cuenta y todos sus datos:
  inmuebles con sus contratos de servicio, contratos de alquiler,
  movimientos y vínculos, más contactos, inquilinos, categorías propias y
  sesiones. R-INM-14 no aplica (R-INM-27).
- **R-USR-26.** La eliminación es definitiva: no se puede deshacer desde la
  app.
- **R-USR-27.** Tras eliminar una cuenta, su `email` queda libre para un alta
  nueva, que empieza sin datos.
- **R-USR-28.** Eliminar una cuenta no afecta a los datos de ninguna otra.

### Exportación de datos

- **R-USR-29.** El usuario puede exportar todos sus datos desde la app (D12).
- **R-USR-30.** La exportación contiene solo los datos del usuario de la
  sesión (R-USR-13) e incluye sus datos de cuenta (`name`, `email`,
  `createdAt`), nunca la contraseña.
- **R-USR-31.** El admin no puede exportar los datos de otra cuenta.

### Avisos de vencimiento

- **R-USR-32.** Los avisos de vencimiento de contratos de alquiler y de
  servicio solo se muestran dentro de la app; no se envían por email
  (ADR-0004).
- **R-USR-33.** Cada usuario solo ve avisos de sus propios contratos
  (R-USR-13).
- **R-USR-34.** Un inmueble archivado no genera avisos (R-INM-25).

## Casos límite

| Caso | Resultado | Regla |
|---|---|---|
| Alta con `Ana@Mail.com` si existe `ana@mail.com` | Se rechaza | R-USR-02 |
| Alta con `"  ana@mail.com "` | Se guarda `"ana@mail.com"` | R-USR-03 |
| Alta que trae `role` = `admin` | Se crea con `user` | R-USR-10 |
| Login antes de verificar el email | Se rechaza | R-USR-05 |
| Login con email inexistente o contraseña mala | Mismo mensaje en ambos | R-USR-08 |
| Recuperar contraseña de un email no registrado | Misma respuesta que si existe | R-USR-07 |
| Usuario `user` abre `/admin` | Acceso denegado | R-USR-16 |
| Admin pide los inmuebles de otro usuario | Falla como "no existe" | R-USR-14, R-USR-15 |
| Admin bloquea una cuenta con sesión abierta | Se cierra la sesión | R-USR-20 |
| Cuenta bloqueada intenta entrar con Google | Se rechaza | R-USR-21 |
| Desbloquear una cuenta | Recupera todos sus datos | R-USR-22, R-USR-23 |
| Eliminar una cuenta con inmuebles con movimientos | Se borra todo | R-USR-25 |
| Alta con el email de una cuenta eliminada | Se acepta, sin datos | R-USR-27 |
| Exportar con otro `owner_id` en la petición | Exporta solo los datos de la sesión | R-USR-30 |
| Contrato de un inmueble archivado a punto de vencer | No genera aviso | R-USR-34 |

## Permisos

| Acción | Usuario sobre su cuenta | Otro usuario | Admin sobre otra cuenta |
|---|---|---|---|
| Registrarse e iniciar sesión | Sí | No aplica | No aplica |
| Ver y editar `name` | Sí | No | No |
| Cambiar `role` | No | No | Ver P-USR-6 |
| Ver metadatos (R-USR-17) | Sí, los suyos | No | Sí |
| Ver contenido (inmuebles, importes...) | Sí, el suyo | No | No |
| Bloquear y desbloquear | No | No | Sí |
| Cerrar sesiones | Sí, las suyas | No | Sí |
| Eliminar la cuenta | Sí | No | Sí |
| Exportar datos | Sí, los suyos | No | No |
| Ver avisos de vencimiento | Sí, los suyos | No | No |

## Referencias

- Glosario: `docs/producto/glosario.md`.
- Decisiones: ADR-0002, ADR-0003, ADR-0004, ADR-0008 y `docs/producto/vision.md`
  (D12).
- Efecto sobre inmuebles: R-INM-25 y R-INM-27 en `docs/dominio/inmueble.md`.
