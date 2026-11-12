import type { Role } from "@/domain/roles";

/** Textos visibles de los valores internos (el codigo usa ingles, la interfaz espanol). */
export const ROLE_LABELS: Record<Role, string> = {
  admin: "Administrador",
  user: "Usuario",
};

export const KIND_LABELS = {
  expense: "Gasto",
  income: "Ingreso",
} as const;

export const SERVICE_TYPE_LABELS = {
  water: "Agua",
  electricity: "Luz",
  gas: "Gas",
  tv: "TV",
  internet: "Internet",
  insurance: "Seguro",
  community: "Comunidad",
  other: "Otros",
} as const;

/** R-SRV-08 */
export const HOLDER_LABELS = {
  owner: "Propietario",
  tenant: "Inquilino",
  other: "Otra persona",
} as const;

/** R-SRV-12 */
export const PERIODICITY_LABELS = {
  monthly: "Mensual",
  bimonthly: "Bimestral",
  quarterly: "Trimestral",
  semiannual: "Semestral",
  annual: "Anual",
} as const;
