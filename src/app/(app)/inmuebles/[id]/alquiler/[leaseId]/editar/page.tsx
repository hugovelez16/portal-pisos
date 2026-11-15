import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { canModifyLease } from "@/domain/lease";
import { centsToInput } from "@/domain/transaction";
import { updateLeaseAction } from "@/features/leases/actions";
import { LeaseForm } from "@/features/leases/components/lease-form";
import { findLease } from "@/features/leases/queries";
import { getProperty } from "@/features/properties/queries";
import { listTenantOptions } from "@/features/tenants/queries";
import { linksToFormValue } from "@/domain/links";

export const dynamic = "force-dynamic";

export default async function EditLeasePage({ params }: { params: Promise<{ id: string; leaseId: string }> }) {
  const { id, leaseId } = await params;
  const p = await getProperty(id);
  const current = await findLease(leaseId);
  // R-ALQ-04: el contrato de otro usuario, de otro inmueble o inexistente responde 404.
  if (!current || current.propertyId !== p.id) notFound();
  const back = `/inmuebles/${id}?pestana=alquiler`;
  // R-ALQ-16: los contratos de un inmueble archivado son de solo lectura.
  if (!canModifyLease(p)) redirect(back);
  const tenants = await listTenantOptions(current.tenantIds);

  return (
    <main className="flex flex-col gap-4">
      <Link href={back} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> <span data-sensitive>{p.alias}</span>
      </Link>
      <h1 className="font-display text-2xl font-semibold">Editar contrato de alquiler</h1>
      <LeaseForm
        action={updateLeaseAction.bind(null, leaseId)}
        initial={{
          propertyId: id,
          tenantIds: current.tenantIds,
          startDate: current.startDate,
          endDate: current.endDate,
          terminationDate: current.terminationDate ?? "",
          baseRent: centsToInput(current.baseRentCents),
          deposit: current.depositCents === null ? "" : centsToInput(current.depositCents),
          links: linksToFormValue(current.links),
          notes: current.notes ?? "",
          passThroughServiceTypes: current.passThroughServiceTypes,
        }}
        tenants={tenants}
        submitLabel="Guardar cambios"
        cancelHref={back}
        showTermination
      />
    </main>
  );
}
