# Diseño

Se rellena en F2 (ADR-0010).

## Prototipos HTML

Desde 2026-11-10 el diseño se hace con prototipos HTML estáticos en
`docs/diseno/prototipos/` (ADR-0010). Sin `package.json` ni dependencias:
Tailwind 4 por CDN con versión fijada.

- Abrir: `xdg-open docs/diseno/prototipos/index.html` o abrir el fichero en el
  navegador. Hace falta red para el CDN de Tailwind, Lucide y las fuentes.
- `base.css`: tokens como variables CSS, claro en `:root` y oscuro con la clase
  `dark` en `<html>`.
- `tema.js`: botón `#tema-toggle` para cambiar de tema. Guarda la elección y,
  sin ella, sigue a `prefers-color-scheme`.
- `index.html`: lista de prototipos.
- `componentes.html`: los componentes base de la tabla "Componentes".
- `propuestas/`: las tres direcciones visuales de la #68 (A. Cuaderno,
  B. Llave y C. Plano). Solo A se aplica; B y C quedan como referencia.
- `propuestas/logo.html`: los tres símbolos del logo de la #167 (A. Puerta,
  B. Llave y C. Cuaderno), sin texto, en tamaños, temas y monocromo.
- `propuestas/landing.html`: las tres propuestas de landing de la #180
  (A. Editorial, B. Producto y C. Ilustrada) a 1280 y 375 px, con las
  capturas de `public/landing/`. `landing.html?ver=a` abre una a tamaño real.
  Se eligió A (2026-11-13) y es la que se aplica; B y C quedan como referencia.
- Cada pantalla nueva es un `.html` que copia la cabecera de `login.html`
  (fuentes, `base.css`, `tema.js`, Tailwind, el bloque `@theme` y Lucide), usa solo tokens (`bg-primary`, `text-muted-foreground`...) y se
  añade como una línea en `index.html` y en "Pantallas previstas".
- Cada pantalla clave se revisa en móvil (320 a 400 px) y en escritorio.

## Dirección visual: Cuaderno

Elegida el 2026-11-11 entre tres propuestas (#68). El producto sustituye al
cuaderno del propietario, y el diseño lo recuerda.

- **Color de marca:** teja (`--primary`, `#b0431b` en claro y `#f08a5d` en
  oscuro) sobre fondos de papel crema (`#faf7f2`) y neutros cálidos.
- **Tipografía:** Fraunces (serifa) para titulares, cifras grandes y el
  logotipo en cursiva, con la clase `font-display`. Inter para el resto.
- **Radios:** medios, con `--radius` de 8 px.
- **Iconografía:** [Lucide](https://lucide.dev), trazo 1,5, a 16 px en texto y
  20 px en listas. Es el set de shadcn/ui (`lucide-react` en F3).
- **Motivo:** papel pautado (clase `.pautado` de `base.css`), solo en paneles
  de marca como el de las pantallas de acceso.
- **Tono:** cercano, con tuteo y frases cortas ("Hola de nuevo", "¿La
  olvidaste?"). Los errores dicen qué pasa y qué hacer, sin culpar.

## Figma (referencia histórica)

- Fichero: [portal-pisos](https://www.figma.com/design/jBq8OQKyCNfcVFNiKiD7AG).
  No se amplía: el cupo del MCP en plan Starter se agotó.
- Contiene los tokens, los componentes base y las pantallas de acceso (#60)
  con la dirección anterior (`neutral` de shadcn/ui), ya sustituida.

## Pantallas previstas

Se revisarán cuando F1 cierre el dominio.

- Pantallas de acceso (#68), cada una con sus estados y los IDs de las reglas
  (`R-USR-NN`):
  - [Registro](prototipos/registro.html): con Google o con nombre, email y
    contraseña; email ya registrado (R-USR-02) y contraseña corta (R-USR-38).
  - [Login](prototipos/login.html): con Google o con email y contraseña; error
    único (R-USR-08), cuenta sin verificar (R-USR-05) y demasiados intentos
    (R-USR-09).
  - [Verificación de email](prototipos/verificacion.html): email enviado y
    email verificado.
  - [Recuperación de contraseña](prototipos/recuperacion.html): solicitud,
    respuesta única (R-USR-07) y nueva contraseña.
- Pantallas de inmuebles (#61), cada una con sus estados y los IDs de las
  reglas en un comentario HTML:
  - [Panel](prototipos/panel.html): resumen del año por inmueble, archivados
    incluidos (R-INM-25), y avisos de vencimiento solo en la app (R-USR-32,
    R-USR-47, R-SRV-34, R-ALQ-36).
  - [Lista de inmuebles](prototipos/inmuebles.html): activos y archivados
    (R-INM-11), con desarchivar (R-INM-22).
  - [Alta y edición de inmueble](prototipos/inmueble-form.html): obligatorios
    (R-INM-06), código postal (R-INM-17), catastro (R-INM-19 y R-INM-20) y
    enlace a la escritura (R-INM-09).
  - [Ficha de inmueble](prototipos/inmueble-ficha.html): pestañas datos,
    servicios, contactos, alquiler y movimientos (estas cuatro en esquema);
    archivar (R-INM-24), solo lectura (R-INM-23) y borrar (R-INM-14 a
    R-INM-16).
- Pantallas de contratos, contactos e inquilinos (#62), cada una con sus
  estados y los IDs de las reglas en un comentario HTML:
  - [Servicios del inmueble](prototipos/servicios.html): vigentes e histórico
    (R-SRV-16, R-SRV-19), varios del mismo tipo (R-SRV-28), dar de baja y
    cambio de compañía (R-SRV-17, R-SRV-18) y borrar (R-SRV-32, R-SRV-33).
  - [Alta y edición de contrato de servicio](prototipos/servicio-form.html):
    titular (R-SRV-25, R-SRV-26), importe (R-SRV-11), fechas (R-SRV-15) y
    corrección frente a cambio real (R-SRV-30, R-SRV-18).
  - [Agenda de contactos](prototipos/contactos.html): teléfono o email
    (R-CON-21, R-CON-22), roles propios (R-CON-26, R-CON-27), vínculos con
    inmuebles (R-CON-12 a R-CON-17) y borrar (R-CON-18).
  - [Inquilinos](prototipos/inquilinos.html): documento (R-ALQ-24, R-ALQ-25),
    archivar y borrar (R-ALQ-28, R-ALQ-29).
  - [Alquiler del inmueble](prototipos/alquiler.html): vigente, próximo y
    terminados (R-ALQ-13, R-ALQ-14), rescindir (R-ALQ-31) y borrar (R-ALQ-35).
  - [Alta y edición de contrato de alquiler](prototipos/alquiler-form.html):
    fechas y renta (R-ALQ-11, R-ALQ-12), suministros repercutidos (R-ALQ-19,
    R-ALQ-20) y prórroga (R-ALQ-30).
- Pantallas de movimientos (#63), cada una con sus estados y los IDs de las
  reglas en un comentario HTML:
  - [Movimientos](prototipos/movimientos.html): lista con filtros, alta rápida
    en móvil, alta y edición (R-MOV-05, R-MOV-07, R-MOV-09, R-MOV-12,
    R-MOV-37), duplicar (R-MOV-26 a R-MOV-28), exportar a CSV (R-MOV-32),
    borrar un gasto enlazado (R-MOV-34) y solo lectura (R-MOV-14).
  - [Cobro de alquiler](prototipos/cobro-form.html): renta base y suministros
    repercutidos (R-MOV-15 a R-MOV-17, R-MOV-35), total calculado (R-MOV-18)
    y factura de origen con su diferencia (R-MOV-19, R-MOV-20, R-MOV-33).
  - [Resumen por piso](prototipos/resumen.html): ingresos, gastos y neto por
    mes o año (R-MOV-29, R-MOV-30) y comparativa entre pisos con archivados
    (R-MOV-31).
- Pantallas de ajustes, admin y legales (#64), cada una con sus estados y los
  IDs de las reglas en un comentario HTML:
  - [Ajustes de cuenta](prototipos/ajustes.html): nombre, antelación de
    avisos (R-USR-46, R-USR-47), categorías propias (R-MOV-22 a R-MOV-24,
    R-MOV-36, R-MOV-39 a R-MOV-41), exportar en ZIP (R-USR-29, R-USR-30,
    R-USR-45) y borrar la cuenta con 30 días de gracia (R-USR-40, R-USR-41).
  - [Admin](prototipos/admin.html): usuarios con solo metadatos (R-USR-17),
    bloquear con motivo y desbloquear (R-USR-20 a R-USR-23, R-USR-39), cerrar
    sesiones, eliminar al momento (R-USR-43), nunca a un admin (R-USR-36),
    métricas (R-USR-18) y acceso denegado (R-USR-16).
  - [Páginas legales](prototipos/legal.html): estructura de aviso legal,
    privacidad y cookies técnicas; los textos son de la #16 y el responsable
    es Vesotel (`docs/producto/vision.md`).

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

Dirección Cuaderno (#68), sobre los nombres de shadcn/ui. Se añaden
`success` y `warning` para ingresos y avisos de vencimiento, y
`destructive-foreground` para el texto sobre `destructive`. Todo par de texto
y fondo (`X-foreground` sobre `X`, `muted-foreground` sobre `background`,
`card` y `muted`, y `primary`, `destructive`, `success` y `warning` como texto
sobre `background` y `card`) cumple AA: contraste de 4,5:1 o más en los dos
temas. Los valores de Figma eran los de `neutral` y ya no coinciden.

| Variable | Light | Dark | CSS |
|---|---|---|---|
| `color/background` | `#faf7f2` | `#171310` | `--background` |
| `color/foreground` | `#1c1917` | `#f3ede4` | `--foreground` |
| `color/card` | `#ffffff` | `#211b17` | `--card` |
| `color/card-foreground` | `#1c1917` | `#f3ede4` | `--card-foreground` |
| `color/popover` | `#ffffff` | `#211b17` | `--popover` |
| `color/popover-foreground` | `#1c1917` | `#f3ede4` | `--popover-foreground` |
| `color/primary` | `#b0431b` | `#f08a5d` | `--primary` |
| `color/primary-foreground` | `#fffaf5` | `#2a1206` | `--primary-foreground` |
| `color/secondary` | `#f0e9df` | `#2e2621` | `--secondary` |
| `color/secondary-foreground` | `#292524` | `#f3ede4` | `--secondary-foreground` |
| `color/muted` | `#f0e9df` | `#2e2621` | `--muted` |
| `color/muted-foreground` | `#675d54` | `#b3a89c` | `--muted-foreground` |
| `color/accent` | `#fbe8dc` | `#3a2219` | `--accent` |
| `color/accent-foreground` | `#7a2e12` | `#ffcfb8` | `--accent-foreground` |
| `color/destructive` | `#b91c1c` | `#f87171` | `--destructive` |
| `color/destructive-foreground` | `#ffffff` | `#450a0a` | `--destructive-foreground` |
| `color/success` | `#2f6b3a` | `#6cc07a` | `--success` |
| `color/success-foreground` | `#ffffff` | `#0b2410` | `--success-foreground` |
| `color/warning` | `#995200` | `#f5b041` | `--warning` |
| `color/warning-foreground` | `#ffffff` | `#3b2300` | `--warning-foreground` |
| `color/border` | `#e5ddd1` | `#3a312a` | `--border` |
| `color/input` | `#d6cbbc` | `#4a3f36` | `--input` |
| `color/ring` | `#b0431b` | `#f08a5d` | `--ring` |

### Tipografía (colección `Base`)

| Variable | Valor | CSS |
|---|---|---|
| `font/family/sans` | Inter | `--font-sans` |
| `font/family/heading` | Fraunces (500 y 600) | `--font-heading` |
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

`radius/sm` = 4, `radius/md` = 6, `radius/lg` = 8 (`--radius` de shadcn),
`radius/xl` = 12 y `radius/full` = 9999, en px. CSS: `--radius-<nombre>`.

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
