import type { ModuleDefinition } from "../registry";

/** Modulo Recibos (R-MOD-02): `code` = `recibos`. Su fila en `module` la inserta una migracion con `status` = `hidden` (R-MOD-04). */
export const recibos: ModuleDefinition = {
  menu: [{ href: "/recibos", label: "Recibos", icon: "FileText" }],
  // R-RCB-05, R-RCB-08: el boton solo existe con el modulo activo; `{id}` se sustituye por el id del cobro.
  pageActions: [
    { slot: "cobro-detalle", label: "Generar recibo informal", href: "/recibos/informal/nuevo?cobro={id}" },
    { slot: "cobro-detalle", label: "Generar recibo formal", href: "/recibos/nuevo?cobro={id}" },
  ],
  // R-RCB-12: "Datos para recibos" de Ajustes, solo con el modulo activo.
  settingsSections: [{ id: "datos-recibos", title: "Datos para recibos", href: "/ajustes#datos-recibos" }],
  help: [],
  tourSteps: [],
};
