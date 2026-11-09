# Preguntas abiertas y decisiones

Documento vivo de la fase de definición. Cuando una pregunta se cierra, la
respuesta se mueve a `docs/decisiones/` (ADR) o a `docs/dominio/` y aquí queda
solo la referencia.

## Contexto (2026-11-09)

Portal de gestión de inmuebles: los usuarios registran los pisos que tienen en
propiedad y los gastos e ingresos de cada piso. Las prioridades del proyecto
son:

- Issues de GitHub para todas las tareas.
- Ramas, CI y despliegue en Komodo.
- Primero se escriben las reglas de dominio y después se implementa.
- Front diseñado en Figma (vía MCP) antes del back.
- Implementación con agentes de IA: Orca, worktrees, una issue y una rama por
  tarea, PR.
- Documentación en Markdown lo bastante acotada para que un agente no tenga que
  leer todo el repo.

## Decisiones tomadas

| # | Tema | Decisión | Notas |
|---|------|----------|-------|
| D1 | Repo remoto | Se crea ya en GitHub (`hugovelez16`). El primer commit solo lleva docs | Pendiente de aprobar el spec |
| D2 | Base de código | Se copia `microapp-template` en un PR de bootstrap, no se usa como template de GitHub | El código entra después del dominio y del Figma |
| D3 | Arquitectura | Next.js fullstack (server actions + capa `domain`), Drizzle, Postgres, Better Auth | Viene de `microapp-template` |
| D4 | Usuarios | SaaS con registro abierto | Cambia `disableSignUp` de la template. Implica verificación de email, aislamiento de datos por usuario y RGPD |
| D5 | Idioma git | Commits y ramas en español (Conventional Commits) | Prevalece sobre el CLAUDE.md global. Código e identificadores en inglés |
| D6 | Ramas | `main` (prod) + `develop` (dev). Los PR van a `develop` | Hay que proteger ambas en GitHub de verdad (la template dice que lo están, pero no) |

| D7 | Login | Email + contraseña (con verificación y recuperación) y Google OAuth, ambos con Better Auth | Hay que crear credenciales en Google Cloud |
| D8 | Email | PROVISIONAL: SMTP de Gmail con contraseña de aplicación, detrás de una interfaz `EmailSender` (nodemailer) | Antes del lanzamiento público, pasar a un proveedor transaccional con dominio propio (issue) |
| D9 | Aislamiento | Por usuario: `owner_id` en cada agregado y todas las consultas filtradas por el usuario de la sesión | Coherente con no tener copropiedad en v1 |
| D10 | Avisos | Los vencimientos solo se ven en la app (panel). Sin emails ni cron en v1 | Los avisos por email quedan como issue futura |
| D11 | Pagos | Gratis en v1. Si en el futuro hay suscripción, la facturaría Vesotel; la pasarela está sin decidir | Issue futura. El modelo no debe impedir planes |
| D12 | RGPD | v1 incluye textos legales (aviso legal, privacidad, cookies técnicas), borrado de cuenta con todos sus datos y exportación de datos | Pendiente: titular o responsable del tratamiento, ¿Vesotel? |
| D14 | Admin de plataforma | Hay roles `admin` y `user` (plugin `admin` de Better Auth) y un panel `/admin`. El admin ve solo metadatos de cada usuario: email, fecha de alta, si está verificado, último acceso, nº de pisos y de movimientos. Puede banear, cerrar sesiones y borrar cuentas. NO ve contenido (pisos, inquilinos, importes) y no puede suplantar | Suplantación con log de auditoría: issue futura |
| D15 | Métricas de admin | Contadores básicos por SQL: usuarios totales, altas por semana, usuarios activos y pisos totales | Sin herramientas externas |
| D16 | Entornos | Un solo host en la red local, gestionado con Komodo, con dos stacks: `portal-pisos-dev` (despliega `develop`) y `portal-pisos-prod` (despliega `main`). Cada stack tiene su propio Postgres | Mismo patrón que saas-ski-portal |
| D17 | Red | Internet -> VPS con Nginx (pasarela a la red local, donde apunta el dominio) -> Nginx Proxy Manager -> `gateway` del compose (nginx, la única entrada del stack) -> app | Al ser la única entrada, el gateway expone un solo puerto y aplica cabeceras de seguridad y rate limit en `/api/auth`. La IP real del cliente se pasa con `X-Forwarded-For` en toda la cadena |
| D18 | Backups | `pg_dump` diario en un contenedor del stack prod; retención de 7 diarios y 4 semanales; copia offsite; restauración documentada y probada | Destino (probable): carpeta del NAS montada por NFS en el host. Ojo: el NAS está en la misma red y el mismo sitio, así que no protege ante incendio, robo o ransomware. Copia fuera de casa: issue futura |
| D19 | Repo | Privado en `hugovelez16`. Imágenes en GHCR privadas: Komodo necesita un token con `read:packages` | Las Actions privadas tienen 2000 min/mes gratis, así que conviene usar caché en el CI. El plan Free NO permite proteger ramas en repos privados: la protección es solo local (hooks de Claude + `.githooks/pre-push`). Ver el spec de F0, sección 4 |
| D20 | Figma | Fichero nuevo creado desde cero con el MCP de Figma: tokens, componentes base y pantallas clave. El usuario lo revisa y lo retoca en Figma | Las pantallas se derivan de `docs/dominio/` |
| D21 | UI kit | shadcn/ui (Radix + Tailwind 4) en código, con el diseño de Figma alineado a sus componentes | Sustituye a los componentes propios de la template |
| D22 | Dispositivo | Responsive, móvil y escritorio por igual: el móvil para apuntes rápidos y consultas, el escritorio para informes y fichas | En Figma hay versión de las dos vistas en cada pantalla clave |
| D23 | Tema | Claro y oscuro desde v1, a partir de los mismos tokens | |
| D24 | Issues | Labels `tipo/*`, `area/*`, `prioridad/*`. GitHub Project con columnas Backlog, Listo para agente, En curso, En revisión y Hecho. Milestone `v1`. Plantillas de issue: tarea de agente, bug e idea | La plantilla de tarea de agente indica qué ficheros hay que leer y los criterios de aceptación |
| D25 | Merge | El agente puede hacer merge a `develop` solo si todos los checks requeridos están en verde y la revisión automática no tiene hallazgos bloqueantes. El merge a `main` (release) lo hace siempre el usuario | `main` y `develop` protegidas, con checks requeridos. Por defecto, squash hacia `develop` y merge commit de `develop` a `main` |
| D26 | Versionado | SemVer con prereleases de dev. (1) En `develop`, `package.json` contiene la PRÓXIMA versión, p. ej. `0.3.0`. (2) Cada push a `develop` hace que `deploy-dev` calcule `0.3.0-dev.<github.run_number>`, etiquete la imagen en GHCR, cree el tag git `v0.3.0-dev.N` y despliegue en el stack dev. (3) El PR de release `develop` -> `main` fija la versión y pasa `[Unreleased]` a `[0.3.0]` en el CHANGELOG; el merge lo hace el usuario. `deploy-prod` publica `v0.3.0` + `latest`. (4) Después del release, un commit en `develop` sube a la siguiente versión. Los PR no tocan la versión; solo añaden su línea en `[Unreleased]` | Así no hay conflictos entre agentes en paralelo y Komodo puede hacer rollback por tag también en dev |
| D29 | Estructura de docs | `AGENTS.md` (mapa y reglas, máx. ~150 líneas), `docs/{README, producto/, dominio/<agregado>.md, decisiones/ADR-*, arquitectura/, flujo/, diseno/}`. Las reglas de dominio tienen ID (R-INM-01…) y los tests las citan. Cada issue de agente lista el contexto exacto que hay que leer. Ficheros de dominio de ~200 líneas como máximo | Aprobada el 2026-11-09 |
| D28 | Hoja de ruta | F0 repo y base documental, F1 reglas de dominio, F2 Figma, F3 bootstrap de código desde microapp-template, F4 funcionalidades (Orca, una issue y un worktree por tarea), F5 release v1 | Aprobada el 2026-11-09. No hay código antes de F3 |
| D27 | Agentes | Solo Claude Code. `AGENTS.md` es la fuente de reglas y `CLAUDE.md` contiene `@AGENTS.md`. Skills en `.claude/skills` | OpenCode o Codex más adelante solo si no complica (leen AGENTS.md). Hoy no se hace ningún trabajo extra para ellos |
| D13 | Nombre | Provisional `portal-pisos` para repo y código | El nombre comercial y el dominio quedan como issue |

## Preguntas pendientes

### Dominio

- P1. RESPONDIDA. Ver `docs/dominio/borrador-modelo.md`, que también
  responde P4 (sí hay inquilinos y contratos) y convierte P6 en la Q2 de ese
  documento.
- P2 a P8: RESPONDIDAS (2026-11-09). Ver la sección "Decisiones del borrador"
  de `docs/dominio/borrador-modelo.md`. El texto original queda debajo como
  referencia.
- P2. ¿Copropiedad? ¿Un inmueble puede pertenecer a varios usuarios, con
  porcentajes? ¿Hay roles por inmueble (propietario, gestor, solo lectura)?
- P3. Gastos: ¿categorías fijas (IBI, comunidad, seguro, hipoteca, suministros,
  reparaciones, gestoría) o personalizables? ¿Gastos recurrentes (mensual,
  anual)?
- P4. Ingresos: ¿solo apuntes sueltos o se modelan inquilinos y contratos de
  alquiler (renta, fianza, fechas)?
- P5. Hipoteca: ¿se modela el préstamo (capital e intereses) o es un gasto más?
- P6. ¿Adjuntos (facturas, contratos, escrituras)? Esto implica almacenamiento
  de ficheros.
- P7. Informes de v1: ¿rentabilidad por piso, resumen anual para la Renta,
  exportar a CSV o PDF?
- P8. ¿Solo EUR? ¿La fiscalidad española (amortización, gastos deducibles) queda
  fuera de v1?

### SaaS

P9 a P13: RESPONDIDAS, ver D7 a D13. Solo queda abierto quién figura como
responsable del tratamiento en los textos legales.

- P9. Registro: ¿email y contraseña con verificación? ¿Login con Google?
  ¿Qué proveedor SMTP o de email transaccional?
- P10. ¿Planes de pago? ¿v1 gratis y Stripe más adelante?
- P11. Aislamiento: ¿por usuario o por "cuenta/organización" (varios usuarios
  comparten cartera)?
- P12. RGPD: borrado de cuenta, exportación de datos, aviso legal y política de
  privacidad. ¿Entran en v1?
- P13. Nombre del producto y dominio.

### Infra y despliegue

P14 a P16: RESPONDIDAS, ver D16 a D19.

- P14. Komodo: ¿qué servidor? ¿Dev y prod en el mismo host? ¿Subdominios?
  ¿Reverse proxy (Nginx, Traefik, Caddy)?
- P15. Backups de Postgres: ¿dónde y con qué frecuencia?
- P16. ¿Repo público o privado? ¿Nombre `portal-pisos`?

### Diseño

P17 y P18: RESPONDIDAS, ver D20 a D23.

- P17. Figma: ¿hay un fichero o diseño de partida, o se diseña desde cero con
  el MCP? ¿Algún design system o librería de componentes de referencia?
- P18. ¿Mobile-first (como la template) o sobre todo escritorio?

### Flujo de trabajo

P19 a P22: RESPONDIDAS, ver D24 a D27.

- P19. ¿GitHub Projects (tablero) además de las issues? ¿Qué labels: tipo,
  área, estado, prioridad?
- P20. ¿Haces tú siempre el merge, o el agente puede hacerlo si el CI pasa?
- P21. ¿SemVer + CHANGELOG obligatorios en cada PR, como en la template y en
  saas-ski-portal?
- P22. ¿Qué agentes lanza Orca: solo Claude, o también Codex u otros? Afecta a
  si `AGENTS.md` es la fuente principal.

## Material de referencia

- Template: `hugovelez16/microapp-template`. Stack Next 16, Drizzle, Better
  Auth, CI y deploy GHCR + Komodo.
- Skills que se pueden reutilizar:
  - `saas-ski-portal/.claude/skills/{smart-commit,smart-push,smart-pr,smart-flow,daily-sync,branch-workspace,workspace-dev,workspace-clean}`
  - `poc-portal/.claude/skills/{issue-create,issue-triage,issue-work,dev-loop}`
    (están pensadas para Forgejo y hay que portarlas a `gh`)
- Orca:
  - `saas-ski-portal/{orca.yaml,bin/orca-setup,bin/orca-archive}`
  - §11 de `saas-ski-portal/docs/empresa/plan-implementacion-empresa.md`
- Hook para proteger ramas: `poc-portal/.claude/hooks/proteger-ramas.mjs`.
- Workflows: `saas-ski-portal/.github/workflows/{ci,deploy-dev,deploy-prod}.yml`.
