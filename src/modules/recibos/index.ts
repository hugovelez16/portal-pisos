import type { ModuleDefinition } from "../registry";

/** Modulo Recibos (R-MOD-02): `code` = `recibos`. Su fila en `module` la inserta una migracion con `status` = `hidden` (R-MOD-04). */
export const recibos: ModuleDefinition = {
  menu: [{ href: "/recibos", label: "Recibos", icon: "FileText" }],
  // R-RCB-05, R-RCB-08: el boton solo existe con el modulo activo; `{id}` se sustituye por el id del cobro.
  pageActions: [{ slot: "cobro-detalle", label: "Generar recibo", href: "/recibos?cobro={id}" }],
  settingsSections: [],
  help: [],
  tourSteps: [],
};
