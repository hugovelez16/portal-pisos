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

## Referencias

- Glosario: `docs/producto/glosario.md`.
- Decisiones: ADR-0002, 0003, 0004 y 0008.
- Roles, aislamiento, admin, bloqueo, eliminación y avisos:
  [usuario.md](usuario.md).
