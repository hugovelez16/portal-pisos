// Pasos del tutorial guiado (R-USR-67): un unico modulo. Para editar un texto basta con cambiarlo aqui.
// `path` es la pagina donde vive el paso; el tutorial navega a ella si el usuario esta en otra. `null`
// deja al usuario donde esta. `{inmueble}` se sustituye por el id del primer inmueble activo.
// `target` es el valor de `data-tour` del elemento a resaltar; `null` centra el dialogo sin resaltar nada.
// Si el elemento no existe (cuenta vacia), el dialogo se centra y el texto sigue valiendo.
// `needsMenu` indica que el elemento vive en el menu lateral, que en movil esta plegado.
// `requiresProperty` quita el paso si la cuenta no tiene ningun inmueble activo.

export type TourStep = {
  id: string;
  path: string | null;
  target: string | null;
  needsMenu: boolean;
  requiresProperty?: boolean;
  title: string;
  body: string;
};

const FICHA = "/inmuebles/{inmueble}";

export const TOUR_STEPS: TourStep[] = [
  {
    id: "bienvenida",
    path: null,
    target: null,
    needsMenu: false,
    title: "Bienvenido a portal-pisos",
    body: "Un recorrido por cada pantalla de la app para ver qué puedes hacer en ella. Puedes saltarlo cuando quieras y repetirlo desde el menú de tu nombre.",
  },
  {
    id: "menu",
    path: null,
    target: "nav",
    needsMenu: true,
    title: "Menú lateral",
    body: "Desde aquí vas a cada sección de la app. En el móvil se pliega tras el botón del menú.",
  },
  {
    id: "panel",
    path: "/panel",
    target: "panel-mes",
    needsMenu: false,
    title: "Panel",
    body: "Tu resumen del día a día: totales del mes y del año, avisos de vencimiento y apuntes recurrentes pendientes. Sin inmuebles solo verás el acceso para añadir el primero.",
  },
  {
    id: "inmuebles-alta",
    path: "/inmuebles",
    target: "inmuebles-alta",
    needsMenu: false,
    title: "Añadir un inmueble",
    body: "Da de alta un piso o un local. Solo hacen falta un alias y la dirección; el resto de datos son opcionales.",
  },
  {
    id: "inmuebles-filtro",
    path: "/inmuebles",
    target: "inmuebles-filtro",
    needsMenu: false,
    title: "Activos y archivados",
    body: "Cambia entre tus inmuebles activos y los archivados, que conservan su historial pero no aceptan cambios. Pulsa uno de la lista para abrir su ficha.",
  },
  {
    id: "ficha-pestanas",
    path: FICHA,
    target: "ficha-pestanas",
    needsMenu: false,
    requiresProperty: true,
    title: "Ficha del inmueble",
    body: "Cada pestaña reúne una parte del inmueble: Datos, Servicios, Contactos, Alquiler y Movimientos. Una marca de aviso indica contratos a punto de vencer.",
  },
  {
    id: "ficha-acciones",
    path: FICHA,
    target: "ficha-acciones",
    needsMenu: false,
    requiresProperty: true,
    title: "Archivar y borrar",
    body: "Archivar pasa el inmueble a solo lectura sin perder nada y se puede deshacer. Borrar solo funciona si no tiene contratos ni movimientos y no se puede deshacer.",
  },
  {
    id: "ficha-servicios",
    path: `${FICHA}?pestana=servicios`,
    target: "ficha-servicios",
    needsMenu: false,
    requiresProperty: true,
    title: "Contratos de servicio",
    body: "Luz, agua, seguro, comunidad y demás contratos, con su histórico y enlaces a sus documentos. Hacer recurrente en un contrato te propone su pago cada periodo.",
  },
  {
    id: "ficha-alquiler",
    path: `${FICHA}?pestana=alquiler`,
    target: "ficha-alquiler",
    needsMenu: false,
    requiresProperty: true,
    title: "Contratos de alquiler",
    body: "Añade el contrato con su inquilino, registra los cobros y guarda el enlace al documento firmado. Hacer recurrente te propone el cobro de la renta cada mes.",
  },
  {
    id: "ficha-contactos",
    path: `${FICHA}?pestana=contactos`,
    target: "ficha-contactos",
    needsMenu: false,
    requiresProperty: true,
    title: "Contactos del inmueble",
    body: "Vincula a este inmueble los contactos de tu agenda que le afectan, como el administrador o un proveedor. Desvincular no borra el contacto.",
  },
  {
    id: "ficha-movimientos",
    path: `${FICHA}?pestana=movimientos`,
    target: "ficha-movimientos",
    needsMenu: false,
    requiresProperty: true,
    title: "Movimientos del inmueble",
    body: "Los ingresos y gastos de este inmueble. Añade uno nuevo, o duplica uno existente para repetirlo con otra fecha.",
  },
  {
    id: "inquilinos-alta",
    path: "/inquilinos",
    target: "inquilinos-alta",
    needsMenu: false,
    title: "Añadir un inquilino",
    body: "Guarda los datos de las personas que te alquilan y el enlace a su documento de identidad. Cada una muestra cuántos contratos tiene.",
  },
  {
    id: "inquilinos-filtro",
    path: "/inquilinos",
    target: "inquilinos-filtro",
    needsMenu: false,
    title: "Activos y archivados",
    body: "Archiva a quien ya no te alquila para quitarlo de la lista sin perder su historial. Aquí lo recuperas cuando quieras.",
  },
  {
    id: "contactos-acciones",
    path: "/contactos",
    target: "contactos-acciones",
    needsMenu: false,
    title: "Añadir contactos y roles",
    body: "Tu agenda de proveedores, administradores y otros contactos. Mis roles te deja crear las etiquetas con las que los clasificas.",
  },
  {
    id: "contactos-filtro",
    path: "/contactos",
    target: "contactos-filtro",
    needsMenu: false,
    title: "Filtrar por rol",
    body: "Elige un rol y pulsa Filtrar para ver solo esos contactos, o Sin rol para los que aún no has clasificado.",
  },
  {
    id: "movimientos-acciones",
    path: "/movimientos",
    target: "movimientos-acciones",
    needsMenu: false,
    title: "Añadir, exportar y recurrentes",
    body: "Añadir apunta un ingreso o un gasto, Exportar CSV descarga los movimientos del filtro activo y Recurrentes abre tus plantillas de pagos periódicos.",
  },
  {
    id: "movimientos-filtros",
    path: "/movimientos",
    target: "movimientos-filtros",
    needsMenu: false,
    title: "Filtros",
    body: "Acota la lista por inmueble, categoría, tipo y fechas. La exportación a CSV respeta lo que filtres aquí.",
  },
  {
    id: "movimientos-lista",
    path: "/movimientos",
    target: "movimientos-lista",
    needsMenu: false,
    title: "Lista de movimientos",
    body: "Cada línea es un ingreso o un gasto: ábrela para verla o editarla, o pulsa Duplicar para repetirla. Con la cuenta vacía aquí saldrán los que apuntes.",
  },
  {
    id: "recurrentes-alta",
    path: "/movimientos/recurrentes",
    target: "recurrentes-alta",
    needsMenu: false,
    title: "Plantillas recurrentes",
    body: "Una plantilla te propone un movimiento periódico en su fecha, y nada se apunta sin que tú lo confirmes. También se crean con Hacer recurrente en un contrato.",
  },
  {
    id: "recurrentes-lista",
    path: "/movimientos/recurrentes",
    target: "recurrentes-lista",
    needsMenu: false,
    title: "Pendientes: confirmar u omitir",
    body: "Los pendientes salen también en el Panel y en Movimientos: Confirmar abre el formulario ya relleno y Omitir salta esa fecha sin apuntar nada. Cada plantilla se puede pausar.",
  },
  {
    id: "resumen-filtros",
    path: "/resumen",
    target: "resumen-filtros",
    needsMenu: false,
    title: "Resumen",
    body: "Totales y gráficos por año o por mes. Compara todos tus inmuebles o elige uno para ver sus gastos por categoría.",
  },
  {
    id: "ajustes",
    path: "/ajustes",
    target: "ajustes-cabecera",
    needsMenu: false,
    title: "Ajustes",
    body: "Aquí cambias tu nombre y tu acceso, con cuántos días de antelación te avisamos de vencimientos, tus categorías y el borrado de la cuenta.",
  },
  {
    id: "ajustes-exportar",
    path: "/ajustes",
    target: "ajustes-exportar",
    needsMenu: false,
    title: "Exportar tus datos",
    body: "Descarga un ZIP con un CSV de cada tipo de dato para tener tu propia copia o abrirla en una hoja de cálculo.",
  },
  {
    id: "usuario",
    path: "/ajustes",
    target: "user-menu",
    needsMenu: true,
    title: "Menú de tu nombre",
    body: "Aquí están Ajustes, el envío de comentarios, el tema y la opción Ver tutorial para repetir este recorrido.",
  },
  {
    id: "ayuda",
    path: "/ajustes",
    target: "ayuda",
    needsMenu: false,
    title: "Botón de ayuda",
    body: "El botón de ayuda, la interrogación de abajo a la derecha, explica en cada pantalla qué es cada apartado. Puedes repetir este recorrido desde el menú de tu nombre, en Ver tutorial.",
  },
];

const SCREENS: [string, string][] = [
  ["/movimientos/recurrentes", "Recurrentes"],
  ["/inmuebles/", "Ficha del inmueble"],
  ["/panel", "Panel"],
  ["/inmuebles", "Inmuebles"],
  ["/inquilinos", "Inquilinos"],
  ["/contactos", "Contactos"],
  ["/movimientos", "Movimientos"],
  ["/resumen", "Resumen"],
  ["/ajustes", "Ajustes"],
];

/** R-USR-67: nombre de la pantalla de una ruta, para rotular el globo mientras la pagina carga. `null` si no hay ruta. */
export function screenLabel(path: string | null): string | null {
  if (!path) return null;
  const pathname = path.split("?")[0]!;
  return SCREENS.find(([prefix]) => (prefix.endsWith("/") ? pathname.startsWith(prefix) : pathname === prefix))?.[1] ?? null;
}

const GROWTH_NOTICE = " Cuando añadas tu primer inmueble, el tutorial mostrará también su ficha; repítelo desde Ver tutorial.";

/**
 * R-USR-67: los pasos de esta cuenta. Quita los de la ficha si no hay inmueble activo, pone el id del
 * primero en sus rutas, avisa en Inmuebles de que la ficha se anadira con el primer inmueble e inserta los pasos de los modulos activos antes de Ajustes.
 */
export function buildTourSteps({ moduleSteps, propertyId }: { moduleSteps: TourStep[]; propertyId: string | null }): TourStep[] {
  const base = TOUR_STEPS.filter((s) => propertyId !== null || !s.requiresProperty)
    .map((s) => (propertyId && s.path ? { ...s, path: s.path.replace("{inmueble}", propertyId) } : s))
    .map((s) => (propertyId === null && s.id === "inmuebles-filtro" ? { ...s, body: s.body + GROWTH_NOTICE } : s));
  const at = base.findIndex((s) => s.id === "ajustes");
  return [...base.slice(0, at), ...moduleSteps, ...base.slice(at)];
}
