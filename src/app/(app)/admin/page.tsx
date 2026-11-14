import Link from "next/link";
import { parseFeedbackKind, parseFeedbackSection } from "@/domain/feedback";
import { AccountList } from "@/features/admin/components/account-list";
import { FeedbackList } from "@/features/admin/components/feedback-list";
import { ModulesPanel } from "@/features/admin/components/modules-panel";
import { MetricsCards } from "@/features/admin/components/metrics-cards";
import { listModulesAdmin } from "@/features/admin/modules-queries";
import { getMetrics, listAccounts, listFeedback } from "@/features/admin/queries";
import { requireAdmin } from "@/server/auth/authorization";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

type SearchParams = { pestana?: string; tipo?: string; seccion?: string };

function Tabs({ active }: { active: "cuentas" | "comentarios" | "modulos" }) {
  const tabs = [
    { id: "cuentas", label: "Cuentas", href: "/admin" },
    { id: "comentarios", label: "Comentarios", href: "/admin?pestana=comentarios" },
    { id: "modulos", label: "Módulos", href: "/admin?pestana=modulos" },
  ] as const;
  return (
    <nav aria-label="Secciones de administración" className="flex gap-1 border-b border-border">
      {tabs.map((tab) => (
        <Link
          key={tab.id}
          href={tab.href}
          aria-current={active === tab.id ? "page" : undefined}
          className={cn(
            "-mb-px border-b-2 px-3 py-2 text-sm",
            active === tab.id ? "border-primary font-medium" : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}

export default async function AdminPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireAdmin();
  const params = await searchParams;

  if (params.pestana === "modulos") {
    const rows = await listModulesAdmin();
    return (
      <main className="flex flex-col gap-6">
        <h1 className="font-display text-2xl font-semibold">Administración</h1>
        <Tabs active="modulos" />
        <section className="flex flex-col gap-3" aria-labelledby="modulos">
          <h2 id="modulos" className="text-sm font-medium tracking-wide text-muted-foreground uppercase">Módulos</h2>
          <ModulesPanel rows={rows} />
        </section>
      </main>
    );
  }

  if (params.pestana === "comentarios") {
    const kind = parseFeedbackKind(params.tipo) ?? undefined;
    const section = parseFeedbackSection(params.seccion) ?? undefined;
    const rows = await listFeedback({ kind, section });
    return (
      <main className="flex flex-col gap-6">
        <h1 className="font-display text-2xl font-semibold">Administración</h1>
        <Tabs active="comentarios" />
        <section className="flex flex-col gap-3" aria-labelledby="comentarios">
          <h2 id="comentarios" className="text-sm font-medium tracking-wide text-muted-foreground uppercase">Comentarios</h2>
          <FeedbackList rows={rows} kind={kind} section={section} />
        </section>
      </main>
    );
  }

  const [metrics, accounts] = await Promise.all([getMetrics(), listAccounts()]);

  return (
    <main className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Administración</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Solo ves datos de cuenta. Lo que cada usuario guarda es privado.
        </p>
      </div>
      <Tabs active="cuentas" />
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
