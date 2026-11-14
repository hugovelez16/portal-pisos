import { z } from "zod";
import type { Role } from "./roles";

/** R-MOD-05: los cuatro estados del catalogo. */
export const MODULE_STATUSES = ["available", "beta", "hidden", "disabled"] as const;
export type ModuleStatus = (typeof MODULE_STATUSES)[number];

export const MODULE_STATUS_LABELS: Record<ModuleStatus, string> = {
  available: "Disponible",
  beta: "Beta",
  hidden: "Oculto",
  disabled: "Apagado",
};

export function isModuleStatus(value: unknown): value is ModuleStatus {
  return typeof value === "string" && (MODULE_STATUSES as readonly string[]).includes(value);
}

type ModuleViewer = { role: Role };
type ModuleAccess = { status: ModuleStatus; betaGranted: boolean };

/**
 * R-MOD-05, R-MOD-06: quien ve un modulo en el catalogo. `betaGranted` solo importa con `beta`
 * (R-MOD-16); `disabled` no lo ve nadie.
 */
export function canSeeModule(viewer: ModuleViewer, module: ModuleAccess): boolean {
  switch (module.status) {
    case "available":
      return true;
    case "beta":
      return viewer.role === "admin" || module.betaGranted;
    case "hidden":
      return viewer.role === "admin";
    case "disabled":
      return false;
  }
}

/** R-MOD-08: solo se activa (y desactiva) lo que se ve; lo demas se trata como inexistente. */
export function canActivateModule(viewer: ModuleViewer, module: ModuleAccess): boolean {
  return canSeeModule(viewer, module);
}

/**
 * R-MOD-17, R-MOD-18: la barrera de acceso a un modulo. Hace falta verlo segun su estado y tenerlo
 * activado; el admin no se salta la activacion.
 */
export function canUseModule(viewer: ModuleViewer, module: ModuleAccess & { enabled: boolean }): boolean {
  return module.enabled && canSeeModule(viewer, module);
}

const moduleEditSchema = z.object({
  status: z.enum(MODULE_STATUSES),
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().min(1).max(300),
  sortOrder: z.string().trim().regex(/^-?\d{1,6}$/).transform(Number),
});

export type ModuleEdit = z.output<typeof moduleEditSchema>;

/** R-MOD-23: edicion del catalogo (estado, nombre, descripcion, orden). `code` y `pricing` no se editan (R-MOD-02, R-MOD-03). */
export function parseModuleEdit(
  input: Record<string, unknown>,
): { ok: true; value: ModuleEdit } | { ok: false; message: string } {
  const parsed = moduleEditSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Revisa el estado, el nombre, la descripción y el orden" };
  return { ok: true, value: parsed.data };
}
