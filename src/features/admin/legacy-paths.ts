type LegacyParams = { pestana?: string; tipo?: string; seccion?: string };

/** Destino de las URL antiguas `/admin?pestana=...`, conservando los filtros de comentarios. */
export function legacyAdminPath({ pestana, tipo, seccion }: LegacyParams): string {
  if (pestana === "modulos") return "/admin/modulos";
  if (pestana === "comentarios") {
    const query = new URLSearchParams();
    if (tipo) query.set("tipo", tipo);
    if (seccion) query.set("seccion", seccion);
    const qs = query.toString();
    return qs ? `/admin/comentarios?${qs}` : "/admin/comentarios";
  }
  return "/admin/cuentas";
}
