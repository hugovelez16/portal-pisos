import type { AdminMetrics } from "../queries";

/** R-USR-18: contadores agregados. */
export function MetricsCards({ metrics }: { metrics: AdminMetrics }) {
  const items = [
    { label: "Usuarios totales", value: metrics.users },
    { label: "Altas en 7 días", value: metrics.signupsLast7Days },
    { label: "Activos en 30 días", value: metrics.activeLast30Days },
    { label: "Inmuebles", value: metrics.properties },
    { label: "Movimientos", value: metrics.transactions },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5" aria-label="Métricas">
      {items.map((item) => (
        <div key={item.label} className="rounded-xl border border-border bg-card p-4 text-card-foreground">
          <dt className="text-xs text-muted-foreground">{item.label}</dt>
          <dd className="mt-1 font-display text-2xl font-semibold">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
