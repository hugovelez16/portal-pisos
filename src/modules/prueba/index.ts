import type { ModuleDefinition } from "../registry";

/** Modulo de prueba de R-MOD-*: solo se publica en los tests e2e, que siembran su fila en `module`. */
export const prueba: ModuleDefinition = {
  menu: [{ href: "/prueba", label: "Módulo de prueba", icon: "Puzzle" }],
  pageActions: [],
  settingsSections: [],
  help: [],
  tourSteps: [],
};
