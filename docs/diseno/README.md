# Diseño

Se rellena en F2 (ADR-0010).

## Prototipos HTML

Desde 2026-11-10 el diseño se hace con prototipos HTML estáticos en
`docs/diseno/prototipos/` (ADR-0010). Sin `package.json` ni dependencias:
Tailwind 4 por CDN con versión fijada.

- Abrir: `xdg-open docs/diseno/prototipos/index.html` o abrir el fichero en el
  navegador. Hace falta red para el CDN de Tailwind y la fuente Inter.
- `base.css`: tokens como variables CSS, claro en `:root` y oscuro con la clase
  `dark` en `<html>`.
- `tema.js`: botón `#tema-toggle` para cambiar de tema. Guarda la elección y,
  sin ella, sigue a `prefers-color-scheme`.
- `index.html`: lista de prototipos.
- `componentes.html`: los componentes base de la tabla "Componentes".
- Cada pantalla nueva es un `.html` que copia la cabecera de
  `componentes.html` (enlaces a `base.css`, `tema.js`, Tailwind y el bloque
  `@theme`), usa solo tokens (`bg-primary`, `text-muted-foreground`...) y se
  añade como una línea en `index.html` y en "Pantallas previstas".
- Cada pantalla clave se revisa en móvil (320 a 400 px) y en escritorio.

## Figma (referencia histórica)

- Fichero: [portal-pisos](https://www.figma.com/design/jBq8OQKyCNfcVFNiKiD7AG).
  No se amplía: el cupo del MCP en plan Starter se agotó.
- Contiene los tokens, los componentes base y las pantallas de acceso (#60).

## Pantallas previstas

Se revisarán cuando F1 cierre el dominio.

- Registro, login, verificación de email y recuperación de contraseña, en la
  página `Acceso` (#60). Cada sección tiene las vistas móvil y escritorio, los
  estados de error y una nota con los IDs de las reglas (`R-USR-NN`):
  - [Registro](https://www.figma.com/design/jBq8OQKyCNfcVFNiKiD7AG?node-id=10-10): con Google o con nombre, email y contraseña.
  - [Login](https://www.figma.com/design/jBq8OQKyCNfcVFNiKiD7AG?node-id=10-128): con Google o con email y contraseña; error único
    (R-USR-08) y cuenta sin verificar (R-USR-05).
  - [Verificación de email](https://www.figma.com/design/jBq8OQKyCNfcVFNiKiD7AG?node-id=10-273): email enviado y email verificado.
  - [Recuperación de contraseña](https://www.figma.com/design/jBq8OQKyCNfcVFNiKiD7AG?node-id=10-319): solicitud, respuesta única
    (R-USR-07) y nueva contraseña.
- Panel: resumen global y avisos de vencimiento.
- Lista de inmuebles y ficha de inmueble, con pestañas: datos, contratos de
  servicio, contactos, alquiler y movimientos.
- Alta y edición de contrato de servicio, con su histórico.
- Agenda de contactos.
- Inquilinos y contratos de alquiler.
- Movimientos: lista con filtros, alta rápida (móvil), duplicar y exportar a
  CSV.
- Cobro de alquiler con sus líneas.
- Resumen por piso.
- Ajustes de cuenta: categorías propias, exportar datos y borrar cuenta.
- Admin: usuarios y métricas.
- Páginas legales.

## Tokens

La fuente de verdad es `docs/diseno/prototipos/base.css`. Estas tablas
describen los mismos valores, que nacieron como variables de Figma, y se
trasladan a variables CSS de Tailwind 4 y shadcn en F3. La columna CSS es el
nombre de la variable.

### Modo claro y oscuro

El plan Starter de Figma solo admite un modo por colección. Por eso el tema no
usa modos: hay dos colecciones de color, `Light` y `Dark`, con las mismas
variables y los mismos nombres; solo cambian los valores. Los componentes se
enlazan a `Light`. Para ver el oscuro, se cambia la colección del enlace o se
duplica el marco. Si el plan pasa a Professional, se fusionan en una colección
`Color` con modos `Light` y `Dark` sin renombrar variables.

Los tokens que no dependen del tema (tipografía, espaciado y radios) están en
una colección `Base`.

### Color (colecciones `Light` y `Dark`)

Base: tema `neutral` de shadcn/ui, convertido de oklch a hex. Se añaden
`success` y `warning` para ingresos y avisos de vencimiento, y
`destructive-foreground` para el texto sobre `destructive`.

| Variable | Light | Dark | CSS |
|---|---|---|---|
| `color/background` | `#ffffff` | `#0a0a0a` | `--background` |
| `color/foreground` | `#0a0a0a` | `#fafafa` | `--foreground` |
| `color/card` | `#ffffff` | `#171717` | `--card` |
| `color/card-foreground` | `#0a0a0a` | `#fafafa` | `--card-foreground` |
| `color/popover` | `#ffffff` | `#171717` | `--popover` |
| `color/popover-foreground` | `#0a0a0a` | `#fafafa` | `--popover-foreground` |
| `color/primary` | `#171717` | `#e5e5e5` | `--primary` |
| `color/primary-foreground` | `#fafafa` | `#171717` | `--primary-foreground` |
| `color/secondary` | `#f5f5f5` | `#262626` | `--secondary` |
| `color/secondary-foreground` | `#171717` | `#fafafa` | `--secondary-foreground` |
| `color/muted` | `#f5f5f5` | `#262626` | `--muted` |
| `color/muted-foreground` | `#737373` | `#a1a1a1` | `--muted-foreground` |
| `color/accent` | `#f5f5f5` | `#262626` | `--accent` |
| `color/accent-foreground` | `#171717` | `#fafafa` | `--accent-foreground` |
| `color/destructive` | `#e7000b` | `#ff6467` | `--destructive` |
| `color/destructive-foreground` | `#ffffff` | `#450a0a` | `--destructive-foreground` |
| `color/success` | `#15803d` | `#22c55e` | `--success` |
| `color/success-foreground` | `#ffffff` | `#052e16` | `--success-foreground` |
| `color/warning` | `#b45309` | `#f59e0b` | `--warning` |
| `color/warning-foreground` | `#ffffff` | `#451a03` | `--warning-foreground` |
| `color/border` | `#e5e5e5` | `#ffffff1a` | `--border` |
| `color/input` | `#e5e5e5` | `#ffffff26` | `--input` |
| `color/ring` | `#a1a1a1` | `#737373` | `--ring` |

### Tipografía (colección `Base`)

| Variable | Valor | CSS |
|---|---|---|
| `font/family/sans` | Inter | `--font-sans` |
| `font/weight/normal` | Regular (400) | `--font-weight-normal` |
| `font/weight/medium` | Medium (500) | `--font-weight-medium` |
| `font/weight/semibold` | Semi Bold (600) | `--font-weight-semibold` |

| Tamaño | `font/size` (px) | `font/line-height` (px) | CSS |
|---|---|---|---|
| `xs` | 12 | 16 | `--text-xs` |
| `sm` | 14 | 20 | `--text-sm` |
| `base` | 16 | 24 | `--text-base` |
| `lg` | 18 | 28 | `--text-lg` |
| `xl` | 20 | 28 | `--text-xl` |
| `2xl` | 24 | 32 | `--text-2xl` |
| `3xl` | 30 | 36 | `--text-3xl` |

### Espaciado (colección `Base`)

Escala de Tailwind, con `--spacing` de 4 px.

| Variable | px | CSS |
|---|---|---|
| `spacing/0` | 0 | `calc(var(--spacing) * 0)` |
| `spacing/1` | 4 | `calc(var(--spacing) * 1)` |
| `spacing/2` | 8 | `calc(var(--spacing) * 2)` |
| `spacing/3` | 12 | `calc(var(--spacing) * 3)` |
| `spacing/4` | 16 | `calc(var(--spacing) * 4)` |
| `spacing/5` | 20 | `calc(var(--spacing) * 5)` |
| `spacing/6` | 24 | `calc(var(--spacing) * 6)` |
| `spacing/8` | 32 | `calc(var(--spacing) * 8)` |
| `spacing/10` | 40 | `calc(var(--spacing) * 10)` |
| `spacing/12` | 48 | `calc(var(--spacing) * 12)` |
| `spacing/16` | 64 | `calc(var(--spacing) * 16)` |

### Radios (colección `Base`)

`radius/sm` = 6, `radius/md` = 8, `radius/lg` = 10 (`--radius` de shadcn),
`radius/xl` = 14 y `radius/full` = 9999, en px. CSS: `--radius-<nombre>`.

## Componentes

Están en `docs/diseno/prototipos/componentes.html`, hechos solo con tokens.
La primera columna conserva el nombre de Figma.

| Componente Figma | Variantes o propiedades | shadcn/ui |
|---|---|---|
| `Button` | Variant: default, secondary, outline, ghost, destructive, link. Size: default, sm, lg. Texto `Label` | `Button` |
| `Badge` | Variant: default, secondary, outline, destructive, success, warning | `Badge` |
| `Label` | Texto `Text` | `Label` |
| `Separator` | Horizontal | `Separator` |
| `Input` | State: default, focus, error, disabled | `Input` |
| `Textarea` | Texto `Placeholder` | `Textarea` |
| `Select` | Disparador con valor y chevron | `Select` (`SelectTrigger`) |
| `Checkbox` | Checked: false, true | `Checkbox` |
| `Switch` | Checked: false, true | `Switch` |
| `Tabs/Trigger` | Active: false, true | `Tabs` (`TabsTrigger`) |
| `Tabs` | Lista con las pestañas de la ficha de inmueble | `Tabs` (`TabsList`) |
| `Alert` | Variant: default, destructive, warning | `Alert` |
| `Card` | Título, descripción y contenido | `Card` |
| `Table` | Cabecera y filas de ejemplo con movimientos | `Table` |
| `Dialog` | Título, descripción y pie con botones | `Dialog` |
