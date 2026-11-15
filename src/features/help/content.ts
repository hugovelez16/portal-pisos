// Contenido de la ayuda contextual: un unico modulo, una entrada por ruta.
// Para editar un texto basta con cambiarlo aqui. Rutas fuera de esta lista no muestran el boton.

export type HelpSection = { heading: string; body: string };

/** Termino de negocio de la pagina y su definicion; coherente con docs/producto/glosario.md. */
export type HelpDefinition = { term: string; meaning: string };

export type HelpRoute = {
  id: string;
  /** Titulo del panel. */
  title: string;
  /** Rutas a las que aplica (pathname sin query). */
  match: RegExp;
  sections: HelpSection[];
  /** Terminos que aparecen en la pagina, con su definicion. */
  definitions: HelpDefinition[];
};

export const HELP_ROUTES: HelpRoute[] = [
  {
    id: "panel",
    title: "Panel",
    match: /^\/panel$/,
    definitions: [
      { term: "Balance", meaning: "Ingresos menos gastos de un periodo, sumando todos tus inmuebles." },
      { term: "Movimiento", meaning: "Un ingreso o un gasto de un inmueble, con su fecha, importe y categoría." },
      { term: "Pendiente", meaning: "Movimiento que una plantilla recurrente propone y que todavía no has confirmado ni omitido." },
      { term: "Plantilla recurrente", meaning: "Describe un movimiento que se repite (cuota, seguro, renta) para que la app te lo proponga en cada periodo." },
      { term: "Contrato de servicio", meaning: "Contrato de suministro o seguro de un inmueble: agua, luz, gas, TV, internet, seguro, comunidad u otro." },
      { term: "Contrato de alquiler", meaning: "Acuerdo con uno o varios inquilinos para alquilar un inmueble, con su renta, fianza y fechas." },
    ],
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
    definitions: [
      { term: "Inmueble", meaning: "Un piso, local u otra propiedad que gestionas. Es el eje de la app: de él cuelgan contratos, contactos y movimientos." },
      { term: "Alias", meaning: "Nombre corto que das al inmueble para reconocerlo en los listados." },
      { term: "Archivar", meaning: "Dejar de usar un inmueble sin borrarlo: deja de aceptar cambios y conserva su historial." },
    ],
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
    definitions: [
      { term: "Contrato de servicio", meaning: "Contrato de suministro o seguro del inmueble: agua, luz, gas, TV, internet, seguro, comunidad u otro." },
      { term: "Titular", meaning: "A nombre de quién está el contrato de servicio: el propietario, el inquilino u otra persona." },
      { term: "Proveedor", meaning: "Compañía, aseguradora o administrador con la que tienes el contrato de servicio." },
      { term: "Periodicidad", meaning: "Cada cuánto se paga un contrato: mensual, bimestral, trimestral, semestral o anual." },
      { term: "Importe de referencia", meaning: "Importe orientativo del contrato. No crea movimientos por sí solo." },
      { term: "Fecha de renovación", meaning: "Día en que se renueva un contrato de servicio; si la rellenas, el panel avisa de su vencimiento." },
      { term: "Dar de baja", meaning: "Poner la fecha de fin a un contrato de servicio sin borrarlo." },
      { term: "Contrato de alquiler", meaning: "Acuerdo con uno o varios inquilinos para alquilar el inmueble, con su renta, fianza y fechas." },
      { term: "Renta base", meaning: "Renta mensual fija del contrato de alquiler, en euros." },
      { term: "Fianza", meaning: "Importe que el inquilino deja en garantía al firmar el contrato de alquiler." },
      { term: "Fecha de rescisión", meaning: "Día en que el contrato de alquiler termina de forma efectiva si se acaba antes de lo previsto." },
      { term: "Repercutir", meaning: "Cobrar al inquilino un suministro que paga el propietario, como el agua." },
      { term: "Suministros repercutidos", meaning: "Los tipos de suministro que el contrato de alquiler permite cobrar al inquilino además de la renta." },
      { term: "Cobro de alquiler", meaning: "Ingreso que registra la renta base y los suministros repercutidos de un mes, cada uno en su línea." },
      { term: "Vigente", meaning: "Contrato en vigor: ya ha empezado y no ha terminado ni se ha dado de baja." },
    ],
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
    definitions: [
      { term: "Inquilino", meaning: "Persona que alquila o ha alquilado uno de tus inmuebles. Se asigna a un contrato de alquiler." },
      { term: "Tipo y número de documento", meaning: "DNI, NIE, pasaporte u otro documento con el que identificas al inquilino." },
      { term: "Archivar", meaning: "Dejar de usar un inquilino sin borrarlo; conserva su historial de contratos." },
    ],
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
    definitions: [
      { term: "Contacto", meaning: "Persona o empresa de tu agenda de trabajo: proveedor, administrador, gestor." },
      { term: "Rol de contacto", meaning: "Oficio o función del contacto (fontanero, electricista...). Hay una lista base y puedes crear los tuyos." },
      { term: "Vincular", meaning: "Asociar un contacto a un inmueble con su rol. Desvincular no borra el contacto." },
    ],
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
    definitions: [
      { term: "Movimiento", meaning: "Un ingreso o un gasto de un inmueble, con fecha, importe y categoría." },
      { term: "Ingreso y gasto", meaning: "El tipo de movimiento: un ingreso suma al balance y un gasto resta." },
      { term: "Categoría", meaning: "Clasifica el movimiento (comunidad, reparaciones, renta...). Hay una lista base y puedes añadir las tuyas." },
      { term: "Duplicar", meaning: "Crear un movimiento nuevo copiando otro." },
      { term: "Cobro de alquiler", meaning: "Ingreso que registra la renta base y los suministros repercutidos de un contrato de alquiler." },
      { term: "Plantilla recurrente", meaning: "Propone un movimiento que se repite para que lo confirmes u omitas." },
      { term: "Pendiente", meaning: "Movimiento propuesto por una plantilla que todavía no has confirmado ni omitido." },
    ],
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
    definitions: [
      { term: "Plantilla recurrente", meaning: "Propone un movimiento periódico para que lo confirmes u omitas; nada se apunta solo." },
      { term: "Pendiente", meaning: "Ocurrencia propuesta por una plantilla que todavía no has confirmado ni omitido." },
      { term: "Próxima fecha", meaning: "Fecha de la ocurrencia de la plantilla que toca confirmar u omitir." },
      { term: "Día del mes", meaning: "Día del 1 al 31 en que cae cada ocurrencia de la plantilla." },
      { term: "Confirmar", meaning: "Revisar el movimiento propuesto y guardarlo: se crea el movimiento y la serie avanza." },
      { term: "Omitir", meaning: "Saltar una pendiente sin crear el movimiento: la serie avanza al periodo siguiente." },
      { term: "Periodicidad", meaning: "Cada cuánto se repite: mensual, bimestral, trimestral, semestral o anual." },
    ],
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
    definitions: [
      { term: "Ingresos y gastos", meaning: "Suma de los movimientos de cada tipo en el periodo elegido." },
      { term: "Balance", meaning: "Ingresos menos gastos del periodo." },
      { term: "Neto", meaning: "El balance de un inmueble en un periodo, ingresos menos gastos." },
      { term: "Categoría", meaning: "Clasifica los movimientos; el resumen desglosa los gastos por categoría." },
    ],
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
    definitions: [
      { term: "Antelación de avisos", meaning: "Días de margen, de 7 a 180, con los que el panel avisa de un contrato que vence." },
      { term: "Categoría", meaning: "Clasifica gastos e ingresos. Una categoría en uso se archiva en vez de borrarse." },
      { term: "Archivar", meaning: "Dejar de usar un elemento sin borrarlo; conserva su historial." },
      { term: "Exportar datos", meaning: "Descarga de todos tus datos en un ZIP de ficheros CSV." },
      { term: "Eliminar la cuenta", meaning: "Borra tu cuenta y todos sus datos. No se puede deshacer." },
    ],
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
    definitions: [
      { term: "Recibo informal", meaning: "Justificante en tamaño A7 que entregas al inquilino al cobrar. No se guarda en la app." },
      { term: "Cobro de alquiler", meaning: "Ingreso con la renta y los suministros repercutidos; de él puede salir un recibo ya relleno." },
      { term: "Repercutir", meaning: "Cobrar al inquilino un suministro que paga el propietario, como el agua." },
    ],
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
