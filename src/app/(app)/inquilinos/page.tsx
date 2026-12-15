import { Plus } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { DocumentLink } from "@/components/ui/document-link";
import { countTenants, countTenantsWithActiveLease, listTenants, listTenantsWithActiveLease } from "@/features/tenants/queries";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

function formatDate(iso: string): string {
  const [year, month, day] = iso.split("-");
  return `${day}/${month}/${year}`;
}

const ID_TYPE_LABELS: Record<string, string> = { dni: "DNI", nie: "NIE", passport: "Pasaporte", other: "Documento" };

export default async function TenantsPage({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  const { estado } = await searchParams;
  const status = estado === "archivados" ? "archived" : estado === "vigentes" ? "current" : "active";
  const [tenants, counts, currentCount] = await Promise.all([
    status === "current" ? listTenantsWithActiveLease() : listTenants(status).then((rows) => rows.map((row) => ({ ...row, activeLeases: [] }))),
    countTenants(),
    countTenantsWithActiveLease(),
  ]);

  const tabs = [
    { href: "/inquilinos", label: `Activos (${counts.active})`, selected: status === "active" },
    { href: "/inquilinos?estado=vigentes", label: `Con contrato vigente (${currentCount})`, selected: status === "current" },
    { href: "/inquilinos?estado=archivados", label: `Archivados (${counts.archived})`, selected: status === "archived" },
  ];

  return (
    <main className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-semibold">Inquilinos</h1>
        <Button asChild size="sm" data-tour="inquilinos-alta">
          <Link href="/inquilinos/nuevo">
            <Plus /> Añadir
          </Link>
        </Button>
      </div>

      <nav aria-label="Filtro de inquilinos" data-tour="inquilinos-filtro" className="inline-flex min-h-9 max-w-full flex-wrap items-center gap-y-1 self-start rounded-lg bg-muted p-1 text-muted-foreground">
        {tabs.map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={tab.selected ? "page" : undefined}
            className={cn("inline-flex h-7 items-center rounded-md px-3 text-sm font-medium whitespace-nowrap", tab.selected && "bg-background text-foreground shadow-sm")}
          >
            {tab.label}
          </Link>
        ))}
      </nav>

      {tenants.length === 0 ? (
        <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">
          {status === "active"
            ? "Aún no tienes inquilinos. Añade el primero."
            : status === "current"
              ? "Ningún inquilino tiene un contrato vigente hoy."
              : "No tienes inquilinos archivados."}
        </p>
      ) : (
        <ul className="grid gap-3">
          {tenants.map((t) => (
            <li key={t.id} className="flex items-center gap-1 rounded-xl border bg-card pr-2 text-card-foreground hover:bg-accent">
              <Link href={`/inquilinos/${t.id}`} className="block min-w-0 flex-1 p-4">
                <p data-sensitive className="font-display text-lg font-semibold">{t.name}</p>
                <p data-sensitive className="mt-1 text-sm text-muted-foreground">
                  {[t.idType ? `${ID_TYPE_LABELS[t.idType]} ${t.idNumber}` : null, t.phone, t.email].filter(Boolean).join(" · ") || "Sin datos de contacto"}
                </p>
                {t.activeLeases.length > 0 ? (
                  <ul className="mt-1 text-xs text-muted-foreground">
                    {t.activeLeases.map((l) => (
                      <li key={l.leaseId} data-sensitive>
                        {l.propertyAlias} · {formatDate(l.startDate)} - {formatDate(l.endDate)}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {!t.leaseCount ? "Sin contratos" : t.leaseCount === 1 ? "1 contrato" : `${t.leaseCount} contratos`}
                  </p>
                )}
              </Link>
              <DocumentLink links={t.links} label="documento de identidad" />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
