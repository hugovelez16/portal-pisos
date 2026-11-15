import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { canModifyServiceContract } from "@/domain/service-contract";
import { centsToInput } from "@/domain/transaction";
import { getProperty } from "@/features/properties/queries";
import { updateServiceContractAction } from "@/features/service-contracts/actions";
import { ServiceContractForm } from "@/features/service-contracts/components/service-contract-form";
import { findServiceContract, listContactOptions } from "@/features/service-contracts/queries";
import { listTenantOptions } from "@/features/tenants/queries";
import { linksToFormValue } from "@/domain/links";

export const dynamic = "force-dynamic";

export default async function EditServiceContractPage({ params }: { params: Promise<{ id: string; contractId: string }> }) {
  const { id, contractId } = await params;
  const p = await getProperty(id);
  const current = await findServiceContract(contractId);
  // R-SRV-05: el contrato de otro usuario, de otro inmueble o inexistente responde 404.
  if (!current || current.propertyId !== p.id) notFound();
  const back = `/inmuebles/${id}?pestana=servicios`;
  // R-SRV-31: los contratos de un inmueble archivado son de solo lectura.
  if (!canModifyServiceContract(p)) redirect(back);
  const [tenants, contacts] = await Promise.all([listTenantOptions(current.tenantId ? [current.tenantId] : []), listContactOptions()]);

  return (
    <main className="flex flex-col gap-4">
      <Link href={back} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> <span data-sensitive>{p.alias}</span>
      </Link>
      <h1 className="font-display text-2xl font-semibold">Editar contrato de servicio</h1>
      <ServiceContractForm
        action={updateServiceContractAction.bind(null, contractId)}
        initial={{
          serviceType: current.serviceType,
          provider: current.provider,
          contractNumber: current.contractNumber ?? "",
          holder: current.holder,
          tenantId: current.tenantId ?? "",
          holderName: current.holderName ?? "",
          contactId: current.contactId ?? "",
          referenceAmount: current.referenceAmountCents === null ? "" : centsToInput(current.referenceAmountCents),
          periodicity: current.periodicity ?? "",
          startDate: current.startDate ?? "",
          endDate: current.endDate ?? "",
          renewalDate: current.renewalDate ?? "",
          links: linksToFormValue(current.links),
          notes: current.notes ?? "",
        }}
        tenants={tenants}
        contacts={contacts}
        submitLabel="Guardar cambios"
        cancelHref={back}
      />
    </main>
  );
}
