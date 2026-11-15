import type { HelpRoute } from "@/features/help/content";
import type { TourStep } from "@/features/tour/steps";
import { prueba } from "./prueba";
import { recibos } from "./recibos";

/** Iconos que un modulo puede pedir para el menu; `app-shell.tsx` los traduce a componentes. */
export type ModuleIconName = "Puzzle" | "FileText";

export type ModuleMenuItem = { href: string; label: string; icon: ModuleIconName };
/** Boton que un modulo anade a una pantalla de otro (por ejemplo "Generar recibo" en el cobro). */
export type ModulePageAction = { slot: string; label: string; href: string };
export type ModuleSettingsSection = { id: string; title: string; href: string };

/** R-MOD-20: todo lo que un modulo aporta a la app; con el modulo inactivo no aparece nada. */
export type ModuleDefinition = {
  menu: ModuleMenuItem[];
  pageActions: ModulePageAction[];
  settingsSections: ModuleSettingsSection[];
  help: HelpRoute[];
  tourSteps: TourStep[];
};

/**
 * R-MOD-02, R-MOD-07: une cada `code` de la tabla `module` con su implementacion. Una fila sin entrada
 * aqui no se muestra; una entrada sin fila no esta disponible. Cada modulo nuevo anade aqui su entrada
 * y su fila en una migracion con `status` = `hidden` (R-MOD-04).
 */
export const MODULE_REGISTRY: Record<string, ModuleDefinition> = {
  // Modulo de prueba: su fila en `module` solo existe en los tests e2e, nunca en una migracion.
  prueba,
  recibos,
};

export function getModuleDefinition(code: string): ModuleDefinition | null {
  return Object.hasOwn(MODULE_REGISTRY, code) ? (MODULE_REGISTRY[code] ?? null) : null;
}
