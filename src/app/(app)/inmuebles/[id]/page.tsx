import { ArrowLeft, ExternalLink, Pencil } from "lucide-react";
import Link from "next/link";
import { isArchived } from "@/domain/property";
import { PropertyActions } from "@/features/properties/components/property-actions";
import { getProperty } from "@/features/properties/queries";
import { Button } from "@/components/ui/button";
import { LinkContactForm, UnlinkContactButton } from "@/features/contacts/components/property-contacts";
import { listLinkableContacts, listPropertyContacts } from "@/features/contacts/queries";
import { listNotices } from "@/features/notices/queries";
import { LeaseList } from "@/features/leases/components/lease-list";
import { listLeases, todayIso } from "@/features/leases/queries";
import { ServiceContractList } from "@/features/service-contracts/components/service-contract-list";
import { listServiceContracts, todayIso as serviceToday } from "@/features/service-contracts/queries";
import { TransactionList } from "@/features/transactions/components/transaction-list";
import { listTransactions } from "@/features/transactions/queries";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

function Item({ label, value, wide }: { label: string; value: string | null; wide?: boolean }) {
  return (
    <div className={wide ? "col-span-2" : undefined}>
      <dt className="text-muted-foreground">{label}</dt>
      <dd data-sensitive className={value ? "font-medium break-words" : "text-muted-foreground"}>{value ?? "-"}</dd>
    </div>
  );
}

/** R-USR-47: la pestaña del contrato con aviso lo indica. */
function NoticeBadge({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span className="ml-1.5 inline-flex size-4 items-center justify-center rounded-full bg-warning text-[10px] font-semibold text-warning-foreground" title="Con aviso de vencimiento">
      <span aria-hidden="true">{count}</span>
      <span className="sr-only">{count === 1 ? "1 aviso de vencimiento" : `${count} avisos de vencimiento`}</span>
    </span>
  );
}

export default async function PropertyPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ pestana?: string }>;
}) {
  const { id } = await params;
  const { pestana } = await searchParams;
  const p = await getProperty(id);
  const archived = isArchived(p);
  const showTransactions = pestana === "movimientos";
  const showLeases = pestana === "alquiler";
  const showContacts = pestana === "contactos";
  const showServices = pestana === "servicios";
  const showData = !showTransactions && !showLeases && !showContacts && !showServices;
  const { notices } = await listNotices();
  const leaseNotices = notices.filter((n) => n.propertyId === p.id && n.kind === "lease").length;
  const serviceNotices = notices.filter((n) => n.propertyId === p.id && n.kind === "service").length;
  const rows = showTransactions ? await listTransactions({ inmueble: p.id }) : [];
  const leases = showLeases ? await listLeases(p.id) : [];
  const services = showServices ? await listServiceContracts(p.id) : [];
  const linkedContacts = showContacts ? await listPropertyContacts(p.id) : [];
  const linkable = showContacts && !archived ? await listLinkableContacts(p.id) : [];

  return (
    <main className="flex flex-col gap-4">
      <Link href="/inmuebles" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Inmuebles
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 data-sensitive className="font-display text-3xl font-semibold">{p.alias}</h1>
            {archived ? (
              <span className="inline-flex rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
                Archivado
              </span>
            ) : null}
          </div>
          <p data-sensitive className="mt-1 text-sm text-muted-foreground">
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
        <Link
          role="tab"
          href={`/inmuebles/${p.id}`}
          aria-selected={showData}
          className={cn("inline-flex h-7 items-center rounded-md px-3 text-sm font-medium whitespace-nowrap", showData && "bg-background text-foreground shadow-sm")}
        >
          Datos
        </Link>
        <Link
          role="tab"
          href={`/inmuebles/${p.id}?pestana=servicios`}
          aria-selected={showServices}
          className={cn("inline-flex h-7 items-center rounded-md px-3 text-sm font-medium whitespace-nowrap", showServices && "bg-background text-foreground shadow-sm")}
        >
          Servicios
          <NoticeBadge count={serviceNotices} />
        </Link>
        <Link
          role="tab"
          href={`/inmuebles/${p.id}?pestana=contactos`}
          aria-selected={showContacts}
          className={cn("inline-flex h-7 items-center rounded-md px-3 text-sm font-medium whitespace-nowrap", showContacts && "bg-background text-foreground shadow-sm")}
        >
          Contactos
        </Link>
        <Link
          role="tab"
          href={`/inmuebles/${p.id}?pestana=alquiler`}
          aria-selected={showLeases}
          className={cn("inline-flex h-7 items-center rounded-md px-3 text-sm font-medium whitespace-nowrap", showLeases && "bg-background text-foreground shadow-sm")}
        >
          Alquiler
          <NoticeBadge count={leaseNotices} />
        </Link>
        <Link
          role="tab"
          href={`/inmuebles/${p.id}?pestana=movimientos`}
          aria-selected={showTransactions}
          className={cn("inline-flex h-7 items-center rounded-md px-3 text-sm font-medium whitespace-nowrap", showTransactions && "bg-background text-foreground shadow-sm")}
        >
          Movimientos
        </Link>
      </div>

      {showServices ? (
        <section className="grid gap-3">
          {archived ? (
            <p className="text-sm text-muted-foreground">El inmueble está archivado: sus contratos de servicio son de solo lectura.</p>
          ) : (
            <Button asChild size="sm" className="justify-self-start">
              <Link href={`/inmuebles/${p.id}/servicios/nuevo`}>Añadir contrato de servicio</Link>
            </Button>
          )}
          {services.length === 0 ? (
            <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">Este inmueble aún no tiene contratos de servicio.</p>
          ) : (
            <ServiceContractList rows={services} propertyId={p.id} today={serviceToday()} editable={!archived} />
          )}
        </section>
      ) : null}

      {showTransactions ? (
        <section className="grid gap-3">
          {archived ? (
            <p className="text-sm text-muted-foreground">El inmueble está archivado: sus movimientos son de solo lectura.</p>
          ) : (
            <Button asChild size="sm" className="justify-self-start">
              <Link href={`/movimientos/nuevo?inmueble=${p.id}`}>Añadir movimiento</Link>
            </Button>
          )}
          {rows.length === 0 ? (
            <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">Este inmueble aún no tiene movimientos.</p>
          ) : (
            <TransactionList rows={rows} showProperty={false} />
          )}
        </section>
      ) : null}

      {showContacts ? (
        <section className="grid gap-3">
          {archived ? (
            <p className="text-sm text-muted-foreground">El inmueble está archivado: sus contactos son de solo lectura. Desarchívalo para vincular o desvincular.</p>
          ) : (
            <LinkContactForm propertyId={p.id} options={linkable} />
          )}
          {linkedContacts.length === 0 ? (
            <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">Este inmueble aún no tiene contactos vinculados.</p>
          ) : (
            <ul className="divide-y divide-border rounded-xl border border-border bg-card text-card-foreground">
              {linkedContacts.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <Link href={`/contactos/${c.id}/editar`} className="font-medium hover:underline">
                      <span data-sensitive>{c.name}</span>
                    </Link>
                    <p data-sensitive className="truncate text-sm text-muted-foreground">{[c.roleName, c.phone, c.email].filter(Boolean).join(" · ")}</p>
                  </div>
                  {archived ? null : <UnlinkContactButton propertyId={p.id} contactId={c.id} name={c.name} />}
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {showLeases ? (
        <section className="grid gap-3">
          {archived ? (
            <p className="text-sm text-muted-foreground">El inmueble está archivado: sus contratos de alquiler son de solo lectura.</p>
          ) : (
            <Button asChild size="sm" className="justify-self-start">
              <Link href={`/inmuebles/${p.id}/alquiler/nuevo`}>Añadir contrato</Link>
            </Button>
          )}
          {leases.length === 0 ? (
            <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">Este inmueble aún no tiene contratos de alquiler.</p>
          ) : (
            <LeaseList rows={leases} propertyId={p.id} today={todayIso()} editable={!archived} />
          )}
        </section>
      ) : null}

      <div className={cn("grid grid-cols-1 gap-4 lg:grid-cols-2", !showData && "hidden")}>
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
            <p data-sensitive className={`mt-3 text-sm whitespace-pre-wrap ${p.notes ? "" : "text-muted-foreground"}`}>{p.notes ?? "-"}</p>
          </section>
        </div>
      </div>

      <PropertyActions id={p.id} alias={p.alias} archived={archived} />
    </main>
  );
}
