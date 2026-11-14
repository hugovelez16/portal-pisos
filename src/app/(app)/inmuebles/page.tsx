import { Plus } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { formatAddress } from "@/features/properties/format";
import { countProperties, listProperties } from "@/features/properties/queries";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function PropertiesPage({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  const { estado } = await searchParams;
  const status = estado === "archivados" ? "archived" : "active";
  const [properties, counts] = await Promise.all([listProperties(status), countProperties()]);

  const tabs = [
    { href: "/inmuebles", label: `Activos (${counts.active})`, selected: status === "active" },
    { href: "/inmuebles?estado=archivados", label: `Archivados (${counts.archived})`, selected: status === "archived" },
  ];

  return (
    <main className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-semibold">Inmuebles</h1>
        <Button asChild size="sm" data-tour="inmuebles-alta">
          <Link href="/inmuebles/nuevo">
            <Plus /> Añadir
          </Link>
        </Button>
      </div>

      <nav aria-label="Filtro de inmuebles" data-tour="inmuebles-filtro" className="inline-flex h-9 items-center self-start rounded-lg bg-muted p-1 text-muted-foreground">
        {tabs.map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={tab.selected ? "page" : undefined}
            className={cn(
              "inline-flex h-7 items-center rounded-md px-3 text-sm font-medium whitespace-nowrap",
              tab.selected && "bg-background text-foreground shadow-sm",
            )}
          >
            {tab.label}
          </Link>
        ))}
      </nav>

      {properties.length === 0 ? (
        <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">
          {status === "active" ? "Aún no tienes inmuebles. Añade el primero." : "No tienes inmuebles archivados."}
        </p>
      ) : (
        <ul className="grid gap-3">
          {properties.map((p) => (
            <li key={p.id}>
              <Link href={`/inmuebles/${p.id}`} className="block rounded-xl border bg-card p-4 text-card-foreground hover:bg-accent">
                <p data-sensitive className="font-display text-lg font-semibold">{p.alias}</p>
                <p data-sensitive className="mt-1 text-sm text-muted-foreground">{formatAddress(p)}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
