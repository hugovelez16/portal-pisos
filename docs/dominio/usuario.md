# Usuario, admin y RGPD (`user`)

Estado: reglas de F1 (issues #7 y #50). Sale de ADR-0002, ADR-0003,
ADR-0004, ADR-0009, de la decisión D12 de `docs/producto/vision.md` y de las
decisiones del usuario (2026-11-10).

Un usuario es la cuenta de una persona en la app y el dueño (`owner`) de
todos sus datos: inmuebles, contratos, contactos, inquilinos, movimientos,
categorías y roles de contacto propios. La gestiona Better Auth (plugin
`admin`).

## Campos

| Campo | Código | Tipo | Obligatorio | Nota |
|---|---|---|---|---|
| Identificador | `id` | identificador | Sí | Lo asigna el sistema; es el `owner_id` de sus datos |
| Nombre | `name` | texto | Sí | Nombre visible en la app |
| Email | `email` | texto | Sí | Único entre todas las cuentas |
| Email verificado | `emailVerified` | sí o no | Sí | Lo marca el sistema |
| Rol | `role` | `user` o `admin` | Sí | Lo fija `ADMIN_EMAILS` (R-USR-35) |
| Bloqueado | `banned` | sí o no | Sí | Por defecto no |
| Motivo del bloqueo | `banReason` | texto | Si está bloqueado | Solo lo ve el admin (R-USR-39) |
| Antelación de avisos | `expiryNoticeDays` | número entero de días | Sí | Por defecto 60 (R-USR-46) |
| Eliminación programada | `deletionScheduledAt` | fecha y hora | No | Con valor: eliminación pendiente (R-USR-41) |
| Fecha de creación | `createdAt` | fecha y hora | Sí | Lo asigna el sistema |

- La contraseña y las cuentas de Google viven en las tablas de Better Auth,
  no en estos campos. La contraseña nunca se guarda en claro.
- El último acceso y los contadores del panel `/admin` se calculan.

## Reglas

Cada regla es una frase verificable. El código y los tests citan su ID.

### Registro y acceso

- **R-USR-01.** El registro es abierto: cualquier persona puede crear una
  cuenta con email y contraseña o con Google (ADR-0002, ADR-0003).
- **R-USR-02.** El `email` es único entre todas las cuentas, sin distinguir
  mayúsculas de minúsculas; un alta con email y contraseña con un email ya
  registrado se rechaza.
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
- **R-USR-37.** Un login con Google cuyo email verificado coincide con el de
  una cuenta existente se vincula a esa cuenta: entra en ella, con sus datos.
- **R-USR-38.** La contraseña tiene 10 caracteres como mínimo, sin reglas de
  composición.

### Roles

- **R-USR-10.** El valor de `role` que llegue en una petición se ignora; lo
  fija R-USR-35.
- **R-USR-11.** Nadie cambia `role` desde la app ni desde `/admin`, tampoco un
  admin: solo cambia al editar `ADMIN_EMAILS`.
- **R-USR-12.** Un `admin` es también un usuario: es dueño de sus propios
  datos y les aplican las mismas reglas que a cualquier usuario.
- **R-USR-35.** Una cuenta tiene `role` = `admin` si y solo si su `email` está
  en la variable de entorno `ADMIN_EMAILS` (sin distinguir mayúsculas); si
  no, tiene `role` = `user`.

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
  desbloquear, cerrar sus sesiones y eliminarla (ADR-0002).
- **R-USR-36.** Desde `/admin` no se puede bloquear ni eliminar una cuenta con
  `role` = `admin`, ni la propia.

### Bloqueo

- **R-USR-20.** Bloquear una cuenta pone `banned` en sí y cierra todas sus
  sesiones abiertas.
- **R-USR-21.** Una cuenta bloqueada no puede iniciar sesión por ningún
  método (contraseña o Google).
- **R-USR-22.** Bloquear no borra ni modifica ningún dato de la cuenta
  (R-INM-27).
- **R-USR-23.** Desbloquear pone `banned` en no y borra `banReason`; el
  usuario vuelve a acceder con todos sus datos.
- **R-USR-39.** Bloquear exige un `banReason` no vacío. El bloqueo es
  indefinido: no se usa `banExpires` y dura hasta que el admin desbloquea.

### Eliminación de la cuenta

- **R-USR-24.** El usuario puede eliminar su propia cuenta desde la app
  (D12), y el admin puede eliminar otras cuentas desde `/admin` (R-USR-36).
- **R-USR-25.** Eliminar una cuenta borra la cuenta y todos sus datos:
  inmuebles con sus contratos de servicio, contratos de alquiler,
  movimientos y vínculos, más contactos, inquilinos, categorías y roles
  propios, y sesiones. R-INM-14 no aplica (R-INM-27).
- **R-USR-26.** Una vez ejecutada (R-USR-42 o R-USR-43), la eliminación es
  definitiva: no se puede deshacer desde la app.
- **R-USR-27.** Tras eliminar una cuenta, su `email` queda libre para un alta
  nueva, que empieza sin datos.
- **R-USR-28.** Eliminar una cuenta no afecta a los datos de ninguna otra.
- **R-USR-40.** Para eliminar su cuenta, el usuario escribe su `email`; si no
  coincide (sin distinguir mayúsculas), se rechaza.
- **R-USR-41.** Al confirmar, `deletionScheduledAt` toma el momento actual
  más 30 días y se cierran las sesiones de la cuenta. Iniciar sesión antes de
  esa fecha cancela la eliminación y deja `deletionScheduledAt` vacío.
- **R-USR-42.** Llegada `deletionScheduledAt` sin cancelar, se borra todo
  según R-USR-25.
- **R-USR-43.** La eliminación desde `/admin` es inmediata, sin plazo.
- **R-USR-44.** Los datos borrados siguen en los backups hasta que esas
  copias rotan según la retención de ADR-0009 (7 diarias y 4 semanales); no
  se borran a mano de las copias. La política de privacidad lo explica.

### Exportación de datos

- **R-USR-29.** El usuario puede exportar todos sus datos desde la app (D12).
- **R-USR-30.** La exportación contiene solo los datos del usuario de la
  sesión (R-USR-13) e incluye sus datos de cuenta (`name`, `email`,
  `createdAt`), nunca la contraseña.
- **R-USR-31.** El admin no puede exportar los datos de otra cuenta.
- **R-USR-45.** La exportación es un ZIP con un CSV por entidad, con el
  formato de R-MOV-32: separador `;`, coma decimal y UTF-8 con BOM.

### Avisos de vencimiento

- **R-USR-32.** Los avisos de vencimiento de contratos de alquiler y de
  servicio solo se muestran dentro de la app; no se envían por email
  (ADR-0004).
- **R-USR-33.** Cada usuario solo ve avisos de sus propios contratos
  (R-USR-13).
- **R-USR-34.** Un inmueble archivado no genera avisos (R-INM-25).
- **R-USR-46.** `expiryNoticeDays` vale 60 por defecto; el usuario lo cambia
  a un entero entre 7 y 180, ambos incluidos. Fuera de ese rango se rechaza.
- **R-USR-47.** Un contrato vigente muestra aviso si su fecha de aviso
  (R-ALQ-36 o R-SRV-34) está entre hoy y hoy más `expiryNoticeDays`, ambos
  incluidos. La antelación es la misma para alquiler y servicio.

## Casos límite

| Caso | Resultado | Regla |
|---|---|---|
| Alta con `Ana@Mail.com` si existe `ana@mail.com` | Se rechaza | R-USR-02 |
| Alta con `"  ana@mail.com "` | Se guarda `"ana@mail.com"` | R-USR-03 |
| Login antes de verificar el email | Se rechaza | R-USR-05 |
| Alta que trae `role` = `admin` y email fuera de `ADMIN_EMAILS` | Se crea con `user` | R-USR-10, R-USR-35 |
| Login con email inexistente o contraseña mala | Mismo mensaje en ambos | R-USR-08 |
| Contraseña de 9 caracteres | Se rechaza | R-USR-38 |
| Login con Google con el email verificado de una cuenta con contraseña | Entra en esa cuenta | R-USR-37 |
| Usuario `user` abre `/admin` | Acceso denegado | R-USR-16 |
| Admin pide los inmuebles de otro usuario | Falla como "no existe" | R-USR-14, R-USR-15 |
| Admin bloquea una cuenta con sesión abierta | Se cierra la sesión | R-USR-20 |
| Admin bloquea sin motivo | Se rechaza | R-USR-39 |
| Admin bloquea o elimina a otro admin o a sí mismo | Se rechaza | R-USR-36 |
| Cuenta bloqueada intenta entrar con Google | Se rechaza | R-USR-21 |
| Eliminar la cuenta escribiendo otro email | Se rechaza | R-USR-40 |
| Entrar 10 días después de pedir la eliminación | Se cancela; conserva sus datos | R-USR-41 |
| Pasan 30 días sin entrar | Se borra todo, movimientos incluidos | R-USR-25, R-USR-42 |
| Alta con el email de una cuenta eliminada | Se acepta, sin datos | R-USR-27 |
| Exportar con otro `owner_id` en la petición | Exporta solo los datos de la sesión | R-USR-30 |
| `expiryNoticeDays` = `5` o `200` | Se rechaza | R-USR-46 |
| Contrato que vence dentro de 60 días con el valor por defecto | Muestra aviso | R-USR-47 |
| Contrato de un inmueble archivado a punto de vencer | No genera aviso | R-USR-34 |

## Permisos

| Acción | Usuario sobre su cuenta | Otro usuario | Admin sobre otra cuenta |
|---|---|---|---|
| Registrarse e iniciar sesión | Sí | No aplica | No aplica |
| Ver y editar `name` y `expiryNoticeDays` | Sí | No | No |
| Cambiar `role` | No | No | No (R-USR-11) |
| Ver metadatos (R-USR-17) | Sí, los suyos | No | Sí |
| Ver contenido (inmuebles, importes...) | Sí, el suyo | No | No |
| Bloquear y desbloquear | No | No | Sí, salvo a un admin (R-USR-36) |
| Cerrar sesiones | Sí, las suyas | No | Sí |
| Eliminar la cuenta | Sí, con plazo (R-USR-41) | No | Sí, salvo a un admin (R-USR-36) |
| Exportar datos | Sí, los suyos | No | No |

## Referencias

- Glosario: `docs/producto/glosario.md`.
- Decisiones: ADR-0002 (roles: sección "Autorización"), 0003, 0004, 0008, 0009, D12.
- Efecto sobre inmuebles: R-INM-25 y R-INM-27 en `docs/dominio/inmueble.md`.
