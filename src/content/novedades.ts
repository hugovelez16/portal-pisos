export type NovedadesGroupTitle = "Nuevo" | "Mejorado" | "Corregido";

export type NovedadesGroup = { title: NovedadesGroupTitle; items: string[] };

export type NovedadesEntry = {
  version: string;
  /** Fecha ISO (AAAA-MM-DD). */
  date: string;
  /** Texto opcional junto a la fecha, por ejemplo "primera versión". */
  note?: string;
  groups: NovedadesGroup[];
};

/**
 * Notas para usuarios, de la más nueva a la más antigua. Se escriben en cada release
 * (no en cada PR), en lenguaje llano y sin detalles internos.
 */
export const NOVEDADES: NovedadesEntry[] = [
  {
    version: "0.3.0",
    date: "2026-11-13",
    groups: [
      {
        title: "Nuevo",
        items: [
          "Apuntes recurrentes: crea plantillas para los gastos e ingresos que se repiten (comunidad, seguro, IBI, renta). La app te los propone en su fecha y los confirmas con un clic. Nada se apunta solo.",
          "Desde un contrato de servicio o de alquiler puedes crear su apunte recurrente con un botón.",
        ],
      },
      {
        title: "Mejorado",
        items: [
          "La página de Novedades resume ahora cada versión en lenguaje sencillo.",
          "Medimos qué funciones se usan (por ejemplo, cuántos inmuebles o movimientos se crean), sin importes ni datos personales.",
        ],
      },
    ],
  },
  {
    version: "0.2.0",
    date: "2026-11-13",
    groups: [
      {
        title: "Nuevo",
        items: [
          "Si olvidas tu contraseña, puedes recuperarla desde la pantalla de acceso.",
          "Puedes cambiar tu contraseña en Ajustes, o crear una si entraste con Google.",
          "La app tiene logo propio.",
        ],
      },
      {
        title: "Mejorado",
        items: [
          "Nuevo menú de usuario, con Ajustes, Enviar comentario, tema claro u oscuro y Salir. Las categorías pasan a Ajustes.",
          'Los desplegables son más legibles y tienen buscador en las listas largas. El tipo de vía se elige de una lista, con la opción "Otro".',
          "Los formularios están mejor alineados.",
          "Medimos qué partes de la app se usan para mejorarla, sin cookies y con tus datos ocultos. Los detalles están en la política de privacidad.",
        ],
      },
    ],
  },
  {
    version: "0.1.0",
    date: "2026-11-12",
    note: "primera versión",
    groups: [
      {
        title: "Nuevo",
        items: [
          "Inmuebles: registra tus pisos con sus datos y archívalos cuando ya no los uses.",
          "Inquilinos y contratos de alquiler, con fianza y suministros repercutidos.",
          "Ingresos y gastos de cada inmueble, con categorías propias y exportación a CSV.",
          "Cobros de alquiler desglosados en renta y suministros, enlazados a la factura de origen.",
          "Contratos de servicio (luz, agua, internet, seguro...) en la ficha de cada inmueble.",
          "Agenda de contactos (administrador, fontanero...) vinculada a tus inmuebles.",
          "Resumen mensual y anual de cada inmueble, comparativa entre inmuebles y un panel con los totales.",
          "Avisos en el panel de los contratos que vencen pronto, con la antelación que elijas.",
          "Descarga de todos tus datos en un ZIP, y borrado de la cuenta con 30 días para arrepentirte.",
          "Envío de comentarios (fallos o mejoras) desde la propia app.",
          "Mejoras de seguridad.",
        ],
      },
    ],
  },
];
