# Changelog

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/)
y versionado [SemVer](https://semver.org/lang/es/). Ver `docs/flujo/git.md`.

## [Unreleased]

### Añadido

- Botón de ayuda (interrogación, esquina inferior derecha) en Panel, Inmuebles (lista y ficha), Inquilinos, Contactos, Movimientos, Apuntes recurrentes, Resumen y Ajustes que abre un panel lateral con cada apartado de la página y qué hace; los textos viven en `src/features/help/content.ts`, un módulo por ruta; se cierra con Esc y devuelve el foco al botón (#190)

### Cambiado

- Quitados `.prettierrc.json` y `.prettierignore`, que se quedaron al quitar Prettier (#183)
- Estructura del repo limpia para publicarlo: `LICENSE` de todos los derechos reservados y `"license": "UNLICENSED"`, `README.md`, estado de `AGENTS.md` y `docs/README.md` al día, spec y plan de F0 en `docs/historico/`, `borrador-modelo.md` marcado como histórico, `lychee.toml` en `.github/`, Prettier eliminado y `e2e/` movido a `tests/e2e/` (#183)

## [0.3.0] - 2026-11-13

### Añadido

- Novedades para usuarios: `/novedades` muestra a todos notas en lenguaje llano por versión (Nuevo, Mejorado y Corregido, de la más nueva a la más antigua, sin "En desarrollo"), escritas en `src/content/novedades.ts` en cada release, y el `CHANGELOG.md` técnico pasa a la pestaña "Changelog técnico" (`?vista=tecnico`), solo para admins (`canViewTechnicalChangelog`, R-USR-16); un usuario normal que fuerza la URL ve las notas; el skill `release` incluye el paso de redactar la entrada (#178)
- Apuntes recurrentes: plantillas por inmueble (`/movimientos/recurrentes`: lista, alta, edición, pausa y borrado) que proponen los movimientos periódicos en su fecha, con periodicidades mensual, bimestral, trimestral, semestral y anual, día del mes (último día si el mes es más corto), primera fecha y fin opcional; las pendientes salen en el panel y en `/movimientos`, una por periodo atrasado, y la más antigua se confirma con el formulario de alta prellenado y editable (crea el movimiento y avanza la serie en la misma transacción) u omite; nada se apunta solo; "Hacer recurrente" en los contratos de servicio con importe y periodicidad y en los contratos de alquiler vigentes, cuya plantilla confirma un cobro con una sola línea de renta base vigente; el ZIP de exportación incluye `plantillas-recurrentes.csv`, la cuenta, el inmueble o el contrato borrados se llevan sus plantillas y una categoría usada por una plantilla se archiva en vez de borrarse; reglas `R-REC-01` a `R-REC-32` en `docs/dominio/recurrente.md`, que sustituyen P3b (#21)
- Métricas de uso en PostHog: se envían siete eventos de negocio (`account_created`, `property_created`, `transaction_created`, `rent_collection_created`, `recurring_template_created`, `lease_created` y `account_export_downloaded`) solo tras guardar con éxito y con las propiedades justas (método de alta, tipo y origen del movimiento, origen de la plantilla); nunca importes, nombres, direcciones, documentos, emails, notas ni ids de registros; sin clave de PostHog no se envía nada y en `/admin` tampoco; sin dependencias nuevas ni cambios en la CSP; textos de privacidad y cookies ajustados (#176)

### Cambiado

- Landing más visual (propuesta A "Editorial" de `docs/diseno/prototipos/propuestas/landing.html`): cabecera fija con "Crear cuenta gratis" como CTA principal (también en el hero y en la banda final, hacia `/registro`) y "Entrar" y "Ya tengo cuenta" como enlaces secundarios; hero con el panel en un marco de navegador hecho con CSS y el cobro superpuesto, cómo funciona en 3 pasos, funciones en filas alternas de captura y texto (apuntes recurrentes, avisos de vencimiento, cobro y resumen), privacidad, preguntas frecuentes con `<details>` y banda final; solo la imagen del hero se precarga; la cuenta de demo siembra plantillas recurrentes con pendientes y `npm run capturas` genera también los detalles `avisos`, `pendientes` y `cobro-lineas` a doble densidad (dejan de usarse `inmueble` y `movimientos`); sin dependencias nuevas ni cambios en la CSP (#180)

## [0.2.0] - 2026-11-13

### Añadido

- Logo de la app: símbolo sin texto (una llave cuyo ojo es una casa, opción B de las tres de `docs/diseno/prototipos/propuestas/logo.html`), en teja que sigue al tema; favicon `public/icon.svg`, iconos de la PWA en `manifest.ts` (`any` en SVG y PNG de 192 y 512, `maskable` con fondo de papel y margen de seguridad), `apple-touch-icon`, imagen Open Graph de la landing y el símbolo junto al nombre en el menú lateral y en la cabecera de la landing; sin cambios en la CSP (#167)
- Menú de usuario: el bloque de nombre y rol del pie del menú lateral abre un menú (Radix, con teclado, Escape y foco de vuelta al botón, también en móvil) con Ajustes, Enviar comentario, tema (claro, oscuro o sistema) y Salir; "Ajustes", "Enviar comentario" y "Categorías" salen de la lista principal y la gestión de categorías pasa a una sección de `/ajustes` (`/ajustes/categorias` sigue funcionando) (#168)
- Contraseña desde Ajustes: la nueva sección "Acceso" de `/ajustes` lista las formas de entrada de la cuenta (email y contraseña, Google); con contraseña, se cambia pidiendo la actual (mínimo 10 caracteres, repetida) y se cierran las demás sesiones sin cerrar la actual; una cuenta creada solo con Google puede añadir una contraseña sin pedir la actual y desde entonces entra de las dos formas; no se ofrece desvincular Google; reglas `R-USR-60` a `R-USR-64` en `docs/dominio/acceso.md` (#155)
- Analítica y grabaciones de sesión con PostHog (UE): se carga solo si el entorno define `NEXT_PUBLIC_POSTHOG_KEY` (se lee en runtime; documentada en `deploy/env/*.env.example`), con `persistence: "memory"` (sin cookies ni almacenamiento local), página vista en cada cambio de ruta y usuario identificado solo con su id interno; las grabaciones cubren landing y app salvo `/admin`, `/recuperar` y `/verificar`, con `maskAllInputs` y el texto de los datos de usuario (importes, direcciones, nombres, contactos, notas) marcado con `data-sensitive`; la CSP permite solo los hosts UE de PostHog y las políticas de privacidad y de cookies lo nombran como encargado, con el interés legítimo como base (#148)
- Logo de Google: el botón "Continuar con Google" de `/login` y `/registro` muestra el logo "G" oficial a cuatro colores, como SVG en línea (`src/components/icons/google.tsx`, `aria-hidden`; el texto del botón es el nombre accesible) y sin cambios en la CSP (#153)
- Recuperación de contraseña: "He olvidado mi contraseña" en `/login` lleva a `/recuperar`, que pide el email y responde lo mismo exista o no la cuenta (límite de 1 por minuto y 5 por hora por email, estado en memoria como el reenvío de verificación); el enlace del email abre `/recuperar/nueva`, que pide la contraseña nueva (mínimo 10 caracteres, repetida), caduca a 1 hora, sirve una vez y, si no sirve, muestra el motivo y pide otro; al guardar se cierran todas las sesiones y se vuelve al login con un aviso; una cuenta creada solo con Google puede fijar así una contraseña y entrar de las dos formas; reglas `R-USR-54` a `R-USR-59` en `docs/dominio/acceso.md` (#154)

### Cambiado

- Formularios: componente común `Field` y fila `FieldRow` (`src/components/ui/field.tsx`: etiqueta, control, ayuda y error debajo, filas alineadas por arriba) usados en los formularios con filas de campos, de modo que el texto de ayuda o de error ya no desalinea las cajas (Nombre/Email y Contraseña/Repite en `/ajustes`, inmuebles, servicios, alquileres, cobros, movimientos, contactos, inquilinos y categorías) (#168)
- Tests sin contraseñas literales (GitGuardian): helper `testPassword()` en `src/test/passwords.ts` que genera una contraseña aleatoria válida (`R-USR-38`) por ejecución, usado en los tests unitarios y e2e; la regla 8 de `AGENTS.md` y el `reviewer` prohíben el literal (#165)
- Formularios: desplegable propio `Select` (estilo Cuaderno, legible en tema claro y oscuro, con teclado, lector de pantalla y búsqueda a partir de 8 opciones) en lugar de todos los `<select>` y `datalist` nativos; el tipo de vía pasa a una lista cerrada de tipos habituales más "Otro" con texto obligatorio (`R-INM-28`; los inmuebles con un tipo fuera de la lista no cambian en la base y se editan como "Otro") y los campos de los formularios se alinean por la base aunque uno tenga texto de ayuda (#149)

### Corregido

- `/novedades` en prod oculta "En desarrollo": la imagen de prod lleva `APP_VERSION` sin `v` (`0.1.0`), así que ahora se oculta con `NODE_ENV=production` y cualquier versión de release (`X.Y.Z` o `vX.Y.Z`, sin prerelease); el pie del menú muestra las versiones de release como `v0.1.0` (#158)

## [0.1.0] - 2026-11-12

### Añadido

- Comentarios desde la app: la entrada "Enviar comentario" del menú abre `/comentarios`, donde el usuario elige fallo o mejora (con un fallo la sección es obligatoria y viene marcada según la ruta de origen; con una mejora no se pide), escribe de 10 a 2000 caracteres y se guarda con su usuario, la versión (`APP_VERSION`), la ruta y la fecha (nueva tabla `feedback`, máximo 10 por hora y usuario, el autor no los ve ni los edita); `/admin` tiene una pestaña "Comentarios" con la lista de más nuevo a más antiguo, filtros por tipo y sección y "Marcar como revisado", solo para admins por la capa de políticas; se borran con la cuenta y no hay email de aviso; reglas `R-COM-01` a `R-COM-11` en `docs/dominio/comentario.md` (#145)
- Versión y novedades: el pie del menú lateral (escritorio y móvil) muestra la versión en curso (`APP_VERSION`, o "dev" si falta) y enlaza a `/novedades`, una ruta privada que muestra el `CHANGELOG.md` en HTML, una sección por versión con su fecha y de la más nueva a la más antigua; `[Unreleased]` aparece como "En desarrollo" y se oculta en prod (`NODE_ENV=production` y versión `vX.Y.Z`), los `#n` quedan como texto sin enlace y la imagen Docker incluye el `CHANGELOG.md` (#144)
- Capturas reales en la landing: `bin/seed-demo` (o `npm run db:seed-demo`) crea en la base local una cuenta de demo idempotente (4 inmuebles, 3 inquilinos con contrato de alquiler, contactos, contratos de servicio con histórico, 12 meses de movimientos y cobros con líneas repercutidas; datos ficticios con DNI de letra válida) y se niega a ejecutarse con `NODE_ENV=production` o con un host de base de datos no local; `npm run capturas` genera con Playwright `public/landing/*.webp` (panel, ficha con servicios, movimientos, cobro y resumen, todas por debajo de 200 KB) y la landing las muestra con su texto alternativo (dependencia de desarrollo `sharp`) (#120)
- Exportar y eliminar la cuenta desde `/ajustes`: "Descargar ZIP" baja un ZIP con un CSV por entidad (cuenta con nombre, email y fecha de alta, inmuebles, contratos de servicio y de alquiler, inquilinos, movimientos, líneas de cobro, categorías y roles propios, contactos y vínculos) en el formato de `src/domain/csv.ts`, solo con los datos de la sesión y sin contraseña; "Borrar cuenta" pide escribir el email (sin distinguir mayúsculas), programa el borrado a 30 días (nueva columna `deletion_scheduled_at`) y cierra todas las sesiones; entrar antes de la fecha lo cancela y lo avisa en el panel, y una tarea en `src/instrumentation.ts` borra al arrancar y cada hora las cuentas vencidas con el mismo borrado en cascada que `/admin` (dependencia `fflate`) (#137)
- Ajustes de cuenta y avisos de vencimiento: `/ajustes` permite cambiar el nombre (obligatorio, sin espacios en los extremos) y la antelación de avisos (entero de 7 a 180 días, 60 por defecto, nueva columna `expiry_notice_days`), y el panel lista los avisos de contratos de alquiler (fin efectivo) y de servicio (`renewalDate` o, si no hay, `endDate`) vigentes cuya fecha cae entre hoy y hoy más la antelación; las pestañas Alquiler y Servicios de la ficha los marcan, los inmuebles archivados no generan avisos y no hay email ni cron (#133)
- Exportar a CSV desde `/movimientos`: el botón descarga exactamente los movimientos del filtro activo, sin tope de filas, con las columnas fecha, inmueble, tipo, categoría, importe, contrato enlazado, justificante y notas, separador `;`, coma decimal y UTF-8 con BOM; los textos que empiezan por `=`, `+`, `-` o `@` se neutralizan contra inyección de fórmulas y el formato queda en `src/domain/csv.ts` para la exportación de la cuenta (#134)
- Contratos de servicio de un inmueble: pestaña Servicios de la ficha con alta, edición, baja (`endDate`) y borrado de contratos de agua, luz, gas, TV, internet, seguro, comunidad u otro, con titular (propietario, inquilino u otra persona) y contacto opcional de la agenda; el formulario de movimiento permite enlazar un contrato de servicio del mismo inmueble (nunca a la vez que uno de alquiler) y el enlace se conserva tras la baja; un contrato con movimientos solo se da de baja, borrar un contacto deja sin contacto sus contratos y un inmueble con contratos de servicio no se borra (#129)
- Reenvío del email de verificación: botón "Reenviar email" en el alta, en el login sin verificar y en la nueva ruta `/verificar`, que muestra el motivo si el enlace está caducado (24 h), ya usado, sustituido por un reenvío o no es válido; límite de 1 reenvío por minuto y 5 por hora por email, exista o no la cuenta, respuesta neutra y solo el último enlace verifica (estado en memoria del proceso, sin cambios de esquema) (#130)
- Contenedores de prod endurecidos: gateway en `nginx-unprivileged` y backup sin root, `read_only` con `tmpfs`, `cap_drop: [ALL]` y `no-new-privileges` en app, gateway y backup, `X-Forwarded-Proto` solo desde proxies de confianza y `APP_BIND` para fijar la IP de publicación del gateway (#117)
- Agenda de contactos: alta, edición, borrado y filtro por rol en `/contactos`, roles base sembrados en la migración y roles propios en `/contactos/roles` (se archivan si tienen contactos), y pestaña Contactos de la ficha de inmueble para vincular y desvincular contactos (no con el inmueble archivado); borrar un contacto borra sus vínculos y borrar un inmueble no borra los contactos (#126)
- `deploy-dev` ya no verifica la versión servida ni usa `APP_URL_DEV` (solo comprueba que Komodo responde al webhook), y `deploy-prod` exige la variable `APP_URL_PROD`: si falta, el job falla con `[ERROR]` en vez de saltarse la verificación de `/api/health`; `infra.md` y la guía de Komodo lo documentan (#115)
- Content-Security-Policy completa con nonce por petición generada en `src/proxy.ts` (`default-src 'self'`, `script-src` con nonce y `strict-dynamic`, `object-src 'none'`, `base-uri`, `form-action` y `frame-ancestors`; `unsafe-eval` solo en desarrollo); el gateway deja de enviar su CSP parcial para que haya una sola efectiva (#116)
- Revisión de seguridad antes de hacer público el repo: informe `docs/seguridad/revision-2026-11.md` (secretos en todo el historial, dependencias, aplicación, contenedores y pasos para publicar), `SECURITY.md` con cómo reportar vulnerabilidades, gateway en `nginx:1.28-alpine` e imagen `app-tools` sin root (#112)
- Landing pública en `/` con hero, funciones de v1, privacidad y llamada a la acción (Entrar y Crear cuenta), huecos `LandingShot` para capturas en `public/landing/<nombre>.webp`, metadatos SEO y Open Graph y `robots.txt` que indexa la landing y no las rutas privadas; con sesión, `/` redirige a `/panel` y al cerrar sesión se vuelve a la landing (#113)
- Panel de administración en `/admin`: entrada "Administración" en el menú solo para admins, lista de usuarios con metadatos y contadores (sin datos de negocio), métricas básicas, bloqueo indefinido con motivo, desbloqueo y eliminación inmediata de cuentas; un admin no puede bloquear ni eliminar a otro admin ni a sí mismo, y el login de una cuenta bloqueada muestra "Tu cuenta está bloqueada" (#114)
- Cobro de alquiler con líneas: desde la pestaña Alquiler de un contrato se registra un ingreso con renta base y una línea por suministro repercutido (solo de los tipos del contrato), cada una con su factura de origen opcional; el total es la suma de las líneas, se edita y se duplica sin copiar las facturas, y borrar el gasto de origen avisa y deja la línea sin enlace (#102)
- Workflows de CI y deploy rehechos: `deploy-dev` y `deploy-prod` con jobs `version`, `build` en matriz (una imagen por job, caché de buildx por `scope`), `tag` y un `deploy` final que solo avisa a Komodo, verifica en `/api/health` que se sirve la versión nueva y se puede repetir solo; el CI junta lint, typecheck y unit, cachea Next y Chromium de Playwright y reutiliza la caché de buildx de los deploy. Cierra #108 (#109)
- Dirección visual Cuaderno en la app: tokens claro y oscuro de `base.css` en `globals.css`, Fraunces e Inter con `next/font`, y menú lateral en escritorio y plegable en móvil en el layout de `(app)`, sin cambios de funcionalidad (#106)
- Inquilinos y contratos de alquiler: alta, edición y archivado de inquilinos en `/inquilinos` (DNI/NIE con letra de control), pestaña Alquiler de la ficha de inmueble con alta y edición de contratos (rescisión, fianza, suministros repercutidos, solapes permitidos), y el archivado de un inmueble se rechaza con un contrato vigente o futuro (#101)
- Sección "Problemas conocidos" en `docs/flujo/despliegue-komodo.md` (login y pull de GHCR, límite de PIDs de Core, `APP_VERSION`, backups y bind mounts de Periphery) y aclaración de token classic y dominio `ghcr.io` en los pasos 1 y 3 (#99)
- Imágenes propias `app-gateway` y `app-backup` (`gateway/Dockerfile`, `deploy/backup/Dockerfile`), publicadas por `deploy-dev` y `deploy-prod` con las mismas etiquetas que `app` y construidas en el job `docker` del CI; `deploy/docker-compose.prod.yml` ya no monta ficheros del repo y se puede pegar en la UI de Komodo (#100)
- `deploy-dev` publica también la etiqueta móvil `dev` (`app` y `app-tools`), y el stack de dev usa `APP_VERSION=dev` con `pull_policy: always` para desplegar la última imagen sin tocar la versión; el servicio `backup` pasa al perfil de compose `backup`, activo solo en prod (`COMPOSE_PROFILES=backup`), y dev queda sin backups ni NAS (#96)
- Resumen por inmueble (año con desglose mensual, mes con sus movimientos y gastos por categoría), comparativa entre inmuebles y panel con los totales del mes y del año en curso; los archivados siguen contando (#88)
- Guía `docs/flujo/despliegue-komodo.md` para desplegar el stack de dev en Komodo y plantillas `deploy/env/dev.env.example` y `prod.env.example` (#94)
- Movimientos y categorías: alta, edición, duplicado, borrado y lista con filtros, alta rápida, pestaña Movimientos de la ficha, categorías propias en `/ajustes/categorias` y lista base sembrada en la migración (#87)
- Páginas públicas `/legal/aviso-legal`, `/legal/privacidad` y `/legal/cookies` con los datos de Vesotel en `src/lib/legal.ts`, enlazadas desde la portada y las pantallas de acceso (#16)
- `deploy/docker-compose.prod.yml` con gateway, app, postgres, migrate y backup, y backups diarios de Postgres al NAS (7 diarias y 4 semanales) con restauración documentada y probada (#17)
- Inmuebles: alta, edición, lista (activos y archivados), ficha con la pestaña Datos, archivado, desarchivado y borrado, con aislamiento por dueño y enlace en el menú (#86)
- Decisión: Vesotel es el responsable del tratamiento (RGPD); se cierra `P-RGPD-1` (#18)
- Skills `workspace-dev` y `workspace-clean` para levantar y cerrar el entorno de un worktree (#15)
- `orca.yaml`, `bin/orca-setup` (puerto y `COMPOSE_PROJECT_NAME` propios por worktree) y `bin/orca-archive` (`down -v`), y `/issue-start` lanza con `--setup run` (#14)
- Base del proyecto: docs, ADRs, hooks de protección local, skills y CI (#1)
- Documenta que los worktrees viven siempre fuera del checkout (#34)
- Reglas de dominio de Inmueble (`docs/dominio/inmueble.md`) (#2)
- Reglas de dominio de Inquilino y Contrato de alquiler (`docs/dominio/alquiler.md`) (#5)
- Reglas de dominio de Contacto (`docs/dominio/contacto.md`) (#4)
- `/issue-start` comprueba que el agente recibe `/issue-work <n>` y lo reenvía si no (#36)
- Reglas de dominio de Movimiento, cobro de alquiler y categoría (`docs/dominio/movimiento.md`) (#6)
- Reglas de dominio de Contrato de servicio (`docs/dominio/contrato-servicio.md`) (#3)
- Reglas de dominio de Usuario, admin y RGPD (`docs/dominio/usuario.md`) (#7)
- `/issue-work` sincroniza el PR con `develop` mediante merge antes de fusionar, con reglas de resolución por fichero (#48)
- `/issue-start` lanza los agentes con Sonnet por defecto (Opus con la label `modelo/opus`) y limita a 2 las issues en curso (#52)
- Fichero de Figma con tokens (colecciones Light, Dark y Base) y componentes base alineados con shadcn/ui, documentados en `docs/diseno/README.md` (#8)
- Dirección visual Cuaderno (teja, Fraunces e Inter, Lucide) con tokens AA en claro y oscuro, tres propuestas en `docs/diseno/prototipos/propuestas/` y pantallas de acceso como prototipos HTML (#68)
- `/issue-work` hace checkpoints `wip` por fase, reanuda tras un corte, comprueba los efectos externos antes de crearlos y admite "pausa" (#55)
- ADR-0002 documenta la autorización sin RBAC en v1 y la capa de políticas única (#56)
- Pantallas de acceso en Figma (registro, login, verificación de email y recuperación de contraseña), en móvil y escritorio, enlazadas en `docs/diseno/README.md` (#60)
- Prototipos HTML de diseño (`docs/diseno/prototipos/`): tokens en `base.css`, tema claro y oscuro, índice y componentes base (#67)
- Base de código importada de `microapp-template`: Next.js, Drizzle, Better Auth con registro abierto, Google, verificación de email, contraseña de 10 caracteres y roles `user`/`admin` por `ADMIN_EMAILS`, módulo único de autorización, shadcn/ui con tema claro y oscuro, y tests unitarios y e2e (#10)
- Prototipos HTML de panel, lista, alta y edición y ficha de inmueble, en móvil y escritorio y en tema claro y oscuro (#61)
- Prototipos HTML de contratos de servicio con su histórico, agenda de contactos con vínculos, inquilinos y contratos de alquiler con rescisión y suministros repercutidos (#62)
- Prototipos HTML de movimientos con filtros, alta rápida, duplicado y exportación a CSV, cobro de alquiler con sus líneas y resumen por piso con comparativa, en móvil y escritorio y en tema claro y oscuro (#63)
- Workflows `deploy-dev` y `deploy-prod`: publican imágenes en GHCR con la versión de `package.json`, crean el tag git y avisan a Komodo por webhook HMAC (se omite con aviso si faltan los secretos) (#13)
- CI de código: lint, typecheck, tests unitarios, e2e con Postgres de servicio y build Docker, con caché de npm y buildx (#12)
- Reglas de reenvío y caducidad (24 h) del email de verificación (R-USR-48 a R-USR-53) en el nuevo `docs/dominio/acceso.md`, que recoge el registro y acceso de `usuario.md`, y estados de reenvío en los prototipos de verificación y login (#65)
- Gateway nginx como única entrada del stack: publica solo `APP_PORT`, añade cabeceras de seguridad y rate limit en `/api/auth` por IP real, y los proxies de confianza se ajustan con `GATEWAY_TRUSTED_PROXIES` (#11)
- Prototipos HTML de ajustes de cuenta (avisos, categorías propias, exportar y borrar con 30 días de gracia), panel de admin con usuarios y métricas, y estructura de las páginas legales, en móvil y escritorio y en tema claro y oscuro (#64)
- Menú lateral común (Panel, Inmuebles, Contactos, Inquilinos, Movimientos y Ajustes) en todos los prototipos y pestañas de la ficha de inmueble enlazadas (#73)

### Cambiado

- Dominio de producción de v1 fijado en `pisos.vesotel.com` en la configuración de ejemplo y las guías de despliegue; D13 deja el nombre comercial abierto (#28) y ADR-0004 fija Gmail SMTP en v1 con el cambio de proveedor en la #27 (#141)
- ADR-0010: los prototipos HTML sustituyen a Figma como herramienta de diseño de F2, por el cupo del MCP en plan Starter (#67)
- Los subagentes usan Sonnet por defecto y Haiku en tareas acotadas; Opus queda para el orquestador (#39)
- Reglas de Inmueble con las decisiones P-INM-1 a P-INM-6: dirección por campos y alias, unicidad y formato del catastro, archivado reversible y borrado (#41)
- Reglas de dominio con las decisiones de las preguntas abiertas de F1 y correcciones de coherencia; las categorías pasan a `docs/dominio/categoria.md` (#50)

### Corregido

- El e2e de movimientos ya no falla de forma intermitente en móvil: tras el error de importe, el test espera a que la action termine y el formulario se reinicie antes de escribir el importe válido, y el reinicio de React ya no lo pisa (reproducido con 16 workers: 21 de 40 fallos antes, 0 de 80 después) (#123)
- `guardas-git` usa el cwd de la sesión, cubre `bash -lc`, `timeout`, `sudo -u`, `eval` y `xargs`, e ignora el cuerpo de los heredocs; se documentan los límites de `bloquear-env` (#33)
- La app arranca sin Google OAuth con `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` vacíos, como en `.env.example`: la cadena vacía cuenta como no definida y se mantiene "las dos o ninguna" (#79)
