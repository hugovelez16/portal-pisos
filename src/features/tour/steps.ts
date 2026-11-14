// Pasos del tutorial guiado (R-USR-67): un unico modulo. Para editar un texto basta con cambiarlo aqui.
// `target` es el valor de `data-tour` del elemento a resaltar; `null` centra el dialogo sin resaltar nada.
// `needsMenu` indica que el elemento vive en el menu lateral, que en movil esta plegado.

export type TourStep = {
  id: string;
  target: string | null;
  needsMenu: boolean;
  title: string;
  body: string;
};

export const TOUR_STEPS: TourStep[] = [
  {
    id: "bienvenida",
    target: null,
    needsMenu: false,
    title: "Bienvenido a portal-pisos",
    body: "Un recorrido de un minuto por las partes principales de la app. Puedes saltarlo cuando quieras y repetirlo desde el menú de tu nombre.",
  },
  {
    id: "menu",
    target: "nav",
    needsMenu: true,
    title: "Menú lateral",
    body: "Desde aquí vas a cada sección de la app. En el móvil se pliega tras el botón del menú.",
  },
  {
    id: "panel",
    target: "nav-panel",
    needsMenu: true,
    title: "Panel",
    body: "Tu resumen del día a día: totales del mes, avisos de vencimiento y apuntes pendientes.",
  },
  {
    id: "inmuebles",
    target: "nav-inmuebles",
    needsMenu: true,
    title: "Inmuebles",
    body: "Tus pisos y locales. Cada ficha reúne sus contratos de servicio, contratos de alquiler y documentos.",
  },
  {
    id: "inquilinos",
    target: "nav-inquilinos",
    needsMenu: true,
    title: "Inquilinos",
    body: "Las personas que te alquilan. Aquí guardas sus datos y ves los contratos de cada una.",
  },
  {
    id: "contactos",
    target: "nav-contactos",
    needsMenu: true,
    title: "Contactos",
    body: "Tu agenda de proveedores, administradores y otros contactos, vinculados a los inmuebles que les afectan.",
  },
  {
    id: "movimientos",
    target: "nav-movimientos",
    needsMenu: true,
    title: "Movimientos y recurrentes",
    body: "Apunta tus ingresos y gastos. Los apuntes recurrentes te proponen los pagos periódicos en su fecha.",
  },
  {
    id: "resumen",
    target: "nav-resumen",
    needsMenu: true,
    title: "Resumen",
    body: "Gráficos y totales por año e inmueble para ver cómo van tus cuentas.",
  },
  {
    id: "usuario",
    target: "user-menu",
    needsMenu: true,
    title: "Ajustes y tutorial",
    body: "En el menú de tu nombre están Ajustes, el envío de comentarios, el tema y la opción Ver tutorial para repetir este recorrido.",
  },
];
