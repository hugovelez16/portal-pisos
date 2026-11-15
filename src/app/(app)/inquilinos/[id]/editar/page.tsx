import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { updateTenantAction } from "@/features/tenants/actions";
import { listTenantLeases } from "@/features/leases/queries";
import { TenantActions } from "@/features/tenants/components/tenant-actions";
import { TenantForm } from "@/features/tenants/components/tenant-form";
import { getTenant } from "@/features/tenants/queries";
import { linksToFormValue } from "@/domain/links";

export const dynamic = "force-dynamic";

export default async function EditTenantPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = await getTenant(id);
  // R-ALQ-17: la ficha lista los contratos en los que el inquilino es cotitular.
  const leases = await listTenantLeases(t.id);

  return (
    <main className="flex flex-col gap-4">
      <Link href="/inquilinos" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Inquilinos
      </Link>
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="font-display text-2xl font-semibold">Editar inquilino</h1>
        {t.archivedAt ? (
          <span className="inline-flex rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">Archivado</span>
        ) : null}
      </div>
      <TenantForm
        action={updateTenantAction.bind(null, id)}
        initial={{
          name: t.name,
          idType: t.idType ?? "",
          idNumber: t.idNumber ?? "",
          phone: t.phone ?? "",
          email: t.email ?? "",
          links: linksToFormValue(t.links),
          notes: t.notes ?? "",
        }}
        submitLabel="Guardar cambios"
        cancelHref="/inquilinos"
      />
      <section aria-labelledby="contratos-inquilino" className="grid gap-2">
        <h2 id="contratos-inquilino" className="font-display text-lg font-semibold">Contratos</h2>
        {leases.length === 0 ? (
          <p className="text-sm text-muted-foreground">Sin contratos de alquiler.</p>
        ) : (
          <ul className="grid gap-1 text-sm">
            {leases.map((l) => (
              <li key={l.id}>
                <Link href={`/inmuebles/${l.propertyId}?pestana=alquiler`} className="underline-offset-4 hover:underline">
                  <span data-sensitive>{l.propertyAlias}</span>
                </Link>{" "}
                <span data-sensitive className="text-muted-foreground">
                  ({l.startDate} a {l.terminationDate ?? l.endDate})
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <TenantActions id={t.id} name={t.name} archived={t.archivedAt !== null} />
    </main>
  );
}
