import { AccountList } from "@/features/admin/components/account-list";
import { MetricsCards } from "@/features/admin/components/metrics-cards";
import { getMetrics, listAccounts } from "@/features/admin/queries";
import { requireAdmin } from "@/server/auth/authorization";

export const dynamic = "force-dynamic";

export default async function AdminAccountsPage() {
  const actor = await requireAdmin();
  const [metrics, accounts] = await Promise.all([getMetrics(), listAccounts()]);

  return (
    <main className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Administración</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Solo ves datos de cuenta. Lo que cada usuario guarda es privado.
        </p>
      </div>
      <section className="flex flex-col gap-3" aria-labelledby="metricas">
        <h2 id="metricas" className="text-sm font-medium tracking-wide text-muted-foreground uppercase">Métricas</h2>
        <MetricsCards metrics={metrics} />
      </section>
      <section className="flex flex-col gap-3" aria-labelledby="usuarios">
        <h2 id="usuarios" className="text-sm font-medium tracking-wide text-muted-foreground uppercase">Usuarios</h2>
        <AccountList accounts={accounts} actor={actor} />
        <p className="text-xs text-muted-foreground">
          Las cuentas admin, la tuya incluida, no se bloquean ni se eliminan desde aquí.
        </p>
      </section>
    </main>
  );
}
