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
