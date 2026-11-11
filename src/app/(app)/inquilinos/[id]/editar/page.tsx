import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { updateTenantAction } from "@/features/tenants/actions";
import { TenantActions } from "@/features/tenants/components/tenant-actions";
import { TenantForm } from "@/features/tenants/components/tenant-form";
import { getTenant } from "@/features/tenants/queries";

export const dynamic = "force-dynamic";

export default async function EditTenantPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = await getTenant(id);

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
          idDocumentUrl: t.idDocumentUrl ?? "",
          notes: t.notes ?? "",
        }}
        submitLabel="Guardar cambios"
        cancelHref="/inquilinos"
      />
      <TenantActions id={t.id} name={t.name} archived={t.archivedAt !== null} />
    </main>
  );
}
