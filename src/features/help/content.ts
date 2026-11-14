// Contenido de la ayuda contextual: un unico modulo, una entrada por ruta.
// Para editar un texto basta con cambiarlo aqui. Rutas fuera de esta lista no muestran el boton.

export type HelpSection = { heading: string; body: string };

export type HelpRoute = {
  id: string;
  /** Titulo del panel. */
  title: string;
  /** Rutas a las que aplica (pathname sin query). */
  match: RegExp;
  sections: HelpSection[];
};

export const HELP_ROUTES: HelpRoute[] = [
  {
    id: "panel",
    title: "Panel",
    match: /^\/panel$/,
    sections: [
      {
        heading: "Totales del mes y del año",
        body: "Ingresos, gastos y balance del mes en curso y del año, sumando todos tus inmuebles. Los importes salen de los movimientos que has apuntado.",
      },
      {
        heading: "Comparativa del año",
        body: "Compara este año con el anterior. El enlace Ver resumen abre el detalle por inmueble y categoría.",
      },
      {
        heading: "Pendientes de apuntes recurrentes",
        body: "Si tienes plantillas recurrentes, aquí salen los movimientos que toca apuntar. Nada se apunta solo: tú confirmas u omites cada uno.",
      },
      {
        heading: "Avisos de vencimiento",
        body: "Contratos de servicio y de alquiler que vencen pronto. Los días de antelación se cambian en Ajustes.",
      },
    ],
  },
  {
    id: "inmuebles",
    title: "Inmuebles",
    match: /^\/inmuebles$/,
    sections: [
      {
        heading: "Lista de inmuebles",
        body: "Cada tarjeta es uno de tus inmuebles. Pulsa una para abrir su ficha con contratos, contactos, alquiler y movimientos.",
      },
      {
        heading: "Añadir inmueble",
        body: "Da de alta un inmueble nuevo. Solo necesitas un alias y la dirección; el resto de datos son opcionales.",
      },
      {
        heading: "Archivados",
        body: "Un inmueble archivado deja de aceptar cambios, pero conserva su historial. Se ven con las pestañas de encima de la lista.",
      },
    ],
  },
  {
    id: "inmueble-ficha",
    title: "Ficha del inmueble",
    match: /^\/inmuebles\/(?!nuevo$)[^/]+$/,
    sections: [
      {
        heading: "Datos",
        body: "Dirección, datos registrales y notas del inmueble. El botón Editar permite cambiarlos o archivar el inmueble.",
      },
      {
        heading: "Servicios",
        body: "Contratos de servicio (luz, agua, seguro...) con su importe, periodicidad y vencimiento. Un contrato con importe y periodicidad se puede convertir en apunte recurrente con Hacer recurrente.",
      },
      {
        heading: "Contactos",
        body: "Personas y empresas vinculadas al inmueble (administrador, fontanero...), cada una con su rol. Vincular o desvincular no borra el contacto.",
      },
      {
        heading: "Alquiler",
        body: "Contratos de alquiler con su inquilino y sus importes. Desde cada contrato se registran los cobros de renta y se puede crear la plantilla recurrente.",
      },
      {
        heading: "Movimientos",
        body: "Gastos e ingresos de este inmueble. Añadir movimiento abre el formulario con el inmueble ya elegido.",
      },
    ],
  },
  {
    id: "inquilinos",
    title: "Inquilinos",
    match: /^\/inquilinos$/,
    sections: [
      {
        heading: "Lista de inquilinos",
        body: "Las personas que alquilan o han alquilado tus inmuebles. Pulsa una tarjeta para ver sus datos y editarlos.",
      },
      {
        heading: "Añadir inquilino",
        body: "Crea un inquilino para poder asignarlo a un contrato de alquiler desde la ficha del inmueble.",
      },
    ],
  },
  {
    id: "contactos",
    title: "Contactos",
    match: /^\/contactos$/,
    sections: [
      {
        heading: "Agenda",
        body: "Tus contactos de trabajo: proveedores, administradores, gestores. Pulsa una tarjeta para ver su detalle y editarlo.",
      },
      {
        heading: "Buscar y filtrar",
        body: "Filtra la lista por rol (o por Sin rol) y pulsa Filtrar.",
      },
      {
        heading: "Mis roles",
        body: "Los roles clasifican a los contactos (por ejemplo, fontanero). Aquí creas y editas los tuyos.",
      },
      {
        heading: "Añadir contacto",
        body: "Da de alta un contacto nuevo. Después puedes vincularlo a uno o varios inmuebles desde su ficha.",
      },
    ],
  },
  {
    id: "movimientos",
    title: "Movimientos",
    match: /^\/movimientos$/,
    sections: [
      {
        heading: "Lista de movimientos",
        body: "Todos tus gastos e ingresos, del más reciente al más antiguo. Pulsa uno para verlo, editarlo, duplicarlo o borrarlo.",
      },
      {
        heading: "Filtros",
        body: "Acota la lista por inmueble, tipo, categoría o fechas y pulsa Filtrar. Quitar filtros vuelve a la lista completa.",
      },
      {
        heading: "Nuevo movimiento",
        body: "Apunta un gasto o un ingreso con su importe, fecha, inmueble y categoría.",
      },
      {
        heading: "Recurrentes",
        body: "Acceso a las plantillas que proponen los movimientos periódicos. Las pendientes también salen encima de esta lista.",
      },
      {
        heading: "Exportar",
        body: "Descarga los movimientos filtrados en un fichero CSV para abrirlo en una hoja de cálculo.",
      },
    ],
  },
  {
    id: "recurrentes",
    title: "Apuntes recurrentes",
    match: /^\/movimientos\/recurrentes$/,
    sections: [
      {
        heading: "Qué es una plantilla",
        body: "Describe un movimiento que se repite (cuota, seguro, renta): inmueble, categoría, importe, periodicidad, día del mes y primera fecha. Puede tener fecha de fin.",
      },
      {
        heading: "Pendientes",
        body: "Cuando llega la fecha, la plantilla propone el movimiento. Si te saltas varios periodos, sale una pendiente por cada uno, empezando por la más antigua (R-REC-18). Nada se apunta solo.",
      },
      {
        heading: "Confirmar y omitir",
        body: "Confirmar abre el formulario de alta ya relleno para que lo revises y guardes; al guardar se crea el movimiento y la serie avanza. Omitir avanza al periodo siguiente sin crear nada.",
      },
      {
        heading: "Pausar y reanudar",
        body: "Pausar deja de proponer movimientos. Al reanudar, los periodos atrasados vuelven a salir como pendientes.",
      },
      {
        heading: "Importes y resúmenes",
        body: "Las plantillas y sus pendientes no suman en los resúmenes hasta que confirmas el movimiento.",
      },
    ],
  },
  {
    id: "resumen",
    title: "Resumen",
    match: /^\/resumen$/,
    sections: [
      {
        heading: "Periodo e inmueble",
        body: "Cambia entre mes y año y, si quieres, elige un inmueble. Con Comparar todos ves los inmuebles lado a lado.",
      },
      {
        heading: "Totales",
        body: "Ingresos, gastos y balance del periodo elegido.",
      },
      {
        heading: "Por inmueble y por categoría",
        body: "Desglose de los totales por inmueble y de los gastos por categoría.",
      },
    ],
  },
  {
    id: "ajustes",
    title: "Ajustes",
    match: /^\/ajustes$/,
    sections: [
      { heading: "Perfil", body: "Tu nombre, con el que te saluda la app." },
      { heading: "Acceso", body: "Las formas con las que entras (correo y contraseña, Google) y el cambio o alta de contraseña." },
      {
        heading: "Avisos de vencimiento",
        body: "Con cuántos días de antelación se avisa en el panel de los alquileres y contratos de servicio que vencen. No se envían emails.",
      },
      {
        heading: "Categorías",
        body: "Gestiona las categorías de gasto e ingreso. Una categoría en uso se archiva en vez de borrarse.",
      },
      {
        heading: "Exportar tus datos",
        body: "Descarga un ZIP con todos tus datos en CSV.",
      },
      {
        heading: "Borrar la cuenta",
        body: "Elimina tu cuenta y todos sus datos. No se puede deshacer.",
      },
    ],
  },
  {
    id: "recibos",
    title: "Recibos",
    match: /^\/recibos$/,
    sections: [
      {
        heading: "Recibo informal",
        body: "Un justificante en tamaño A7 para entregar al inquilino cuando cobras. No se guarda en la app: cada vez que lo necesitas lo generas de nuevo.",
      },
      {
        heading: "Desde un cobro o en blanco",
        body: "Con Generar recibo en el detalle de un cobro, el formulario sale relleno con la fecha, el importe, el asunto y los inquilinos. Desde el menú Recibos sale en blanco. En los dos casos puedes retocar cualquier campo.",
      },
      {
        heading: "Imprimir o guardar como PDF",
        body: "Generar recibo abre la hoja A7 con recuadro para la firma. Pulsa Imprimir y elige la impresora o Guardar como PDF en el diálogo del navegador.",
      },
    ],
  },
];

/** Ayuda de la ruta actual, o `null` si esa pagina no tiene. */
export function getHelpContent(pathname: string): HelpRoute | null {
  const clean = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return HELP_ROUTES.find((r) => r.match.test(clean)) ?? null;
}
