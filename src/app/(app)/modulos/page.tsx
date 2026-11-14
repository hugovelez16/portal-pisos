import { ModuleCard } from "@/features/modules/components/module-card";
import { listCatalog } from "@/features/modules/queries";

export const dynamic = "force-dynamic";

export default async function ModulesPage() {
  const modules = await listCatalog();
  return (
    <main className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Módulos</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Funciones opcionales. Activa solo las que necesites; al desactivar un módulo tus datos se conservan.
        </p>
      </div>
      {modules.length === 0 ? (
        <p className="text-sm text-muted-foreground">Todavía no hay módulos disponibles.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {modules.map((module) => (
            <li key={module.code}>
              <ModuleCard module={module} />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
