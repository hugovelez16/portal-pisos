import { ArrowLeft, ExternalLink, Pencil } from "lucide-react";
import Link from "next/link";
import { isArchived } from "@/domain/property";
import { PropertyActions } from "@/features/properties/components/property-actions";
import { getProperty } from "@/features/properties/queries";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

const OTHER_TABS = ["Servicios", "Contactos", "Alquiler", "Movimientos"];

function Item({ label, value, wide }: { label: string; value: string | null; wide?: boolean }) {
  return (
    <div className={wide ? "col-span-2" : undefined}>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={value ? "font-medium break-words" : "text-muted-foreground"}>{value ?? "-"}</dd>
    </div>
  );
}

export default async function PropertyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await getProperty(id);
  const archived = isArchived(p);

  return (
    <main className="flex flex-col gap-4">
      <Link href="/inmuebles" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Inmuebles
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-3xl font-semibold">{p.alias}</h1>
            {archived ? (
              <span className="inline-flex rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
                Archivado
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {p.streetType} {p.streetName} {p.streetNumber} · {p.postalCode} {p.municipality}, {p.province}
          </p>
        </div>
        {archived ? null : (
          <Button asChild variant="outline" size="sm">
            <Link href={`/inmuebles/${p.id}/editar`}>
              <Pencil /> Editar
            </Link>
          </Button>
        )}
      </div>

      <div role="tablist" className="flex h-9 max-w-full items-center overflow-x-auto rounded-lg bg-muted p-1 text-muted-foreground sm:self-start">
        <span role="tab" aria-selected="true" className="inline-flex h-7 items-center rounded-md bg-background px-3 text-sm font-medium whitespace-nowrap text-foreground shadow-sm">
          Datos
        </span>
        {OTHER_TABS.map((tab) => (
          <span key={tab} role="tab" aria-selected="false" aria-disabled="true" title="Próximamente" className="inline-flex h-7 items-center rounded-md px-3 text-sm font-medium whitespace-nowrap opacity-60">
            {tab}
          </span>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">Servicios, contactos, alquiler y movimientos: próximamente.</p>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-xl border bg-card p-4 text-card-foreground sm:p-6">
          <h2 className="font-semibold">Dirección</h2>
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            <Item wide label="Vía" value={`${p.streetType} ${p.streetName}, ${p.streetNumber}`} />
            <Item label="Portal" value={p.block} />
            <Item label="Escalera" value={p.staircase} />
            <Item label="Piso" value={p.floor} />
            <Item label="Puerta" value={p.door} />
            <Item label="Código postal" value={p.postalCode} />
            <Item label="Municipio" value={p.municipality} />
            <Item label="Provincia" value={p.province} />
            <Item wide label="Dirección extra" value={p.addressExtra} />
          </dl>
        </section>

        <div className="grid gap-4">
          <section className="rounded-xl border bg-card p-4 text-card-foreground sm:p-6">
            <h2 className="font-semibold">Datos registrales</h2>
            <dl className="mt-4 grid gap-3 text-sm">
              <Item label="Referencia catastral" value={p.cadastralReference} />
              <Item label="Registro de la propiedad" value={p.landRegistry} />
              <div>
                <dt className="text-muted-foreground">Escritura</dt>
                <dd>
                  {p.deedUrl ? (
                    <a href={p.deedUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline">
                      Abrir enlace <ExternalLink className="size-3.5" />
                    </a>
                  ) : (
                    <span className="text-muted-foreground">-</span>
                  )}
                </dd>
              </div>
            </dl>
          </section>
          <section className="rounded-xl border bg-card p-4 text-card-foreground sm:p-6">
            <h2 className="font-semibold">Notas</h2>
            <p className={`mt-3 text-sm whitespace-pre-wrap ${p.notes ? "" : "text-muted-foreground"}`}>{p.notes ?? "-"}</p>
          </section>
        </div>
      </div>

      <PropertyActions id={p.id} alias={p.alias} archived={archived} />
    </main>
  );
}
