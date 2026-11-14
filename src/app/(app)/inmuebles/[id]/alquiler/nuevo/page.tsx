import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { canCreateLease } from "@/domain/lease";
import { createLeaseAction } from "@/features/leases/actions";
import { LeaseForm } from "@/features/leases/components/lease-form";
import { getProperty } from "@/features/properties/queries";
import { listTenantOptions } from "@/features/tenants/queries";

export const dynamic = "force-dynamic";

export default async function NewLeasePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await getProperty(id);
  // R-ALQ-15: un inmueble archivado no admite contratos nuevos.
  if (!canCreateLease(p)) redirect(`/inmuebles/${id}?pestana=alquiler`);
  const tenants = await listTenantOptions();
  const back = `/inmuebles/${id}?pestana=alquiler`;

  return (
    <main className="flex flex-col gap-4">
      <Link href={back} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> <span data-sensitive>{p.alias}</span>
      </Link>
      <h1 className="font-display text-2xl font-semibold">Nuevo contrato de alquiler</h1>
      <LeaseForm
        action={createLeaseAction.bind(null, id)}
        initial={{
          propertyId: id,
          tenantIds: [],
          startDate: "",
          endDate: "",
          terminationDate: "",
          baseRent: "",
          deposit: "",
          signedContractUrl: "",
          notes: "",
          passThroughServiceTypes: [],
        }}
        tenants={tenants}
        submitLabel="Guardar contrato"
        cancelHref={back}
      />
    </main>
  );
}
