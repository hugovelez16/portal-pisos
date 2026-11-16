# Registro y acceso (`user`)

Estado: reglas de F1 (issues #7 y #65). Sale de `docs/dominio/usuario.md`, de
ADR-0003, ADR-0004 y de las decisiones del usuario (2026-11-10 y 2026-11-11).
Los IDs `R-USR-*` no cambian al moverse de fichero.

Cubre el alta, el login y la verificación del email de la cuenta de
[usuario.md](usuario.md). Los campos están allí.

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

### Verificación y reenvío del email

- **R-USR-48.** El enlace de verificación caduca a las 24 horas de enviarse.
- **R-USR-49.** El usuario puede pedir el reenvío del email de verificación
  desde las pantallas "Enviado", "Login sin verificar" y "Enlace caducado o ya
  usado".
- **R-USR-50.** Los reenvíos tienen un límite de 1 por minuto y 5 por hora para
  cada `email` (por cuenta si existe), exista o no la cuenta. Superado el límite, no se envía nada y se
  muestra un mensaje de límite superado.
- **R-USR-51.** La respuesta a un reenvío es la misma exista o no la cuenta y
  esté o no verificada (como R-USR-07); solo se envía el email si la cuenta
  existe y tiene `emailVerified` en no.
- **R-USR-52.** Cada reenvío invalida el enlace anterior: solo el último
  enlace enviado verifica la cuenta.
- **R-USR-53.** Un enlace caducado (R-USR-48), ya usado o invalidado
  (R-USR-52) no verifica la cuenta y muestra el motivo y el botón de reenviar
  (R-USR-49).

### Recuperación de contraseña

Desarrolla R-USR-07 y R-USR-38. Decisión del usuario (2026-11-12), versión
0.1.1.

- **R-USR-54.** El usuario pide la recuperación desde `/recuperar` con su
  email. La respuesta es la misma exista o no la cuenta (R-USR-07) y solo se
  envía el email si la cuenta existe.
- **R-USR-55.** Las peticiones de recuperación tienen un límite de 1 por
  minuto y 5 por hora para cada `email`, exista o no la cuenta. Superado el
  límite, no se envía nada y se muestra un mensaje de límite superado.
- **R-USR-56.** El enlace de recuperación caduca a 1 hora de enviarse y solo
  sirve una vez.
- **R-USR-57.** Un enlace caducado, ya usado o no válido no cambia la
  contraseña y muestra el motivo y la opción de pedir otro enlace.
- **R-USR-58.** Al guardar la contraseña nueva (mínimo de R-USR-38, repetida
  igual) se cierran todas las sesiones de la cuenta y se vuelve al login con un
  aviso.
- **R-USR-59.** Una cuenta creada solo con Google puede fijar una contraseña
  por este flujo: la recuperación crea la contraseña y desde entonces se puede
  entrar de las dos formas (Google o email y contraseña).

### Límite por IP

Desarrolla R-USR-50 y R-USR-55. Decisión de la issue #241.

- **R-USR-68.** Las peticiones públicas (sin sesión) que envían correo o usan
  un token tienen un límite por IP del cliente: 10 por hora entre reenvío de
  verificación y recuperación de contraseña juntos, y 20 por hora para fijar la
  contraseña con el token del enlace. Superado el límite, no se envía ni se
  consume nada y la respuesta es la de "límite superado" de R-USR-50 y R-USR-55,
  sin revelar si la cuenta existe (R-USR-51). El límite se suma al de cada email.
  Los contadores viven en memoria de la app y se reinician con cada
  despliegue (límite conocido). Sin IP de cliente (sin gateway delante) no se
  limita por IP.

### Contraseña desde Ajustes

Desarrolla R-USR-38 y R-USR-59. Decisión del usuario (2026-11-12): sección
"Acceso" en `/ajustes`, solo para la cuenta de la sesión.

- **R-USR-60.** `/ajustes` muestra las formas de entrada de la cuenta: "Email y
  contraseña" si tiene contraseña y "Google" si tiene Google vinculado.
- **R-USR-61.** Una cuenta con contraseña la cambia pidiendo la actual; la
  contraseña nueva cumple R-USR-38 y se repite igual. Con la actual
  equivocada no cambia nada.
- **R-USR-62.** Al cambiar la contraseña se cierran las demás sesiones de la
  cuenta; la sesión desde la que se cambia sigue abierta.
- **R-USR-63.** Una cuenta sin contraseña (creada con Google) puede añadir una
  sin pedir la actual; cumple R-USR-38 y se repite igual. Desde entonces entra
  con Google o con email y contraseña (como R-USR-59).
- **R-USR-64.** Desvincular Google no se ofrece en esta versión.

## Casos límite

| Caso | Resultado | Regla |
|---|---|---|
| Alta con `Ana@Mail.com` si existe `ana@mail.com` | Se rechaza | R-USR-02 |
| Alta con `"  ana@mail.com "` | Se guarda `"ana@mail.com"` | R-USR-03 |
| Login antes de verificar el email | Se rechaza | R-USR-05 |
| Login con email inexistente o contraseña mala | Mismo mensaje en ambos | R-USR-08 |
| Contraseña de 9 caracteres | Se rechaza | R-USR-38 |
| Login con Google con el email verificado de una cuenta con contraseña | Entra en esa cuenta | R-USR-37 |
| Abrir el enlace a las 23 h 59 min de enviarse | Verifica la cuenta | R-USR-48 |
| Abrir el enlace a las 24 h y 1 min | No verifica; muestra "caducado" y reenviar | R-USR-48, R-USR-53 |
| Abrir dos veces el mismo enlace | La segunda muestra "ya usado" y reenviar | R-USR-53 |
| Abrir el enlace anterior tras un reenvío | No verifica; muestra el motivo y reenviar | R-USR-52, R-USR-53 |
| Pedir un segundo reenvío a los 30 s | Se rechaza con el mensaje de límite | R-USR-50 |
| Pedir un sexto reenvío dentro de la misma hora | Se rechaza con el mensaje de límite | R-USR-50 |
| Pedir reenvío con un email sin cuenta | Misma respuesta; no se envía nada | R-USR-51 |
| Pedir reenvío con una cuenta ya verificada | Misma respuesta; no se envía nada | R-USR-51 |
| Pedir reenvío desde el login sin verificar | Se reenvía, sujeto al límite | R-USR-49, R-USR-50 |
| Pedir recuperación con un email sin cuenta | Misma respuesta; no se envía nada | R-USR-54 |
| Pedir una segunda recuperación a los 30 s | Se rechaza con el mensaje de límite | R-USR-55 |
| Pedir correos para 11 emails distintos desde la misma IP en una hora | El 11.º se rechaza con el mensaje de límite; no se envía nada | R-USR-68 |
| Fijar contraseña 21 veces desde la misma IP en una hora | La 21.ª se rechaza con el mensaje de límite | R-USR-68 |
| Abrir el enlace de recuperación a 1 h y 1 min | No cambia la contraseña; muestra "caducado" y pedir otro | R-USR-56, R-USR-57 |
| Abrir dos veces el mismo enlace de recuperación | El segundo muestra "ya usado" y pedir otro | R-USR-56, R-USR-57 |
| Contraseña nueva de 9 caracteres o distinta en la repetición | Se rechaza; el enlace sigue vigente | R-USR-38, R-USR-58 |
| Guardar la contraseña nueva con sesiones abiertas | Todas se cierran y se vuelve al login con aviso | R-USR-58 |
| Recuperar la contraseña de una cuenta solo de Google | Se crea la contraseña; entra con Google o con email | R-USR-59 |
| Cambiar la contraseña con la actual mal escrita | Se rechaza; no cambia nada | R-USR-61 |
| Cambiar la contraseña con 9 caracteres o distinta en la repetición | Se rechaza | R-USR-38, R-USR-61 |
| Cambiar la contraseña con otra sesión abierta | La otra se cierra; esta sigue | R-USR-62 |
| Cuenta solo de Google en `/ajustes` | Muestra "Google" y ofrece añadir contraseña | R-USR-60, R-USR-63 |
| Añadir contraseña a una cuenta solo de Google | Se crea sin pedir la actual; entra de las dos formas | R-USR-63 |

## Referencias

- Glosario: `docs/producto/glosario.md`.
- Decisiones: ADR-0002, 0003, 0004 y 0008.
- Roles, aislamiento, admin, bloqueo, eliminación y avisos:
  [usuario.md](usuario.md).
