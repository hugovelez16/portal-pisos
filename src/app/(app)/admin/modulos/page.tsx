import { ModulesPanel } from "@/features/admin/components/modules-panel";
import { listModulesAdmin } from "@/features/admin/modules-queries";
import { requireAdmin } from "@/server/auth/authorization";

export const dynamic = "force-dynamic";

export default async function AdminModulesPage() {
  await requireAdmin();
  const rows = await listModulesAdmin();
  return (
    <main className="flex flex-col gap-6">
      <h1 className="font-display text-2xl font-semibold">Administración</h1>
      <section className="flex flex-col gap-3" aria-labelledby="modulos">
        <h2 id="modulos" className="text-sm font-medium tracking-wide text-muted-foreground uppercase">Módulos</h2>
        <ModulesPanel rows={rows} />
      </section>
    </main>
  );
}
