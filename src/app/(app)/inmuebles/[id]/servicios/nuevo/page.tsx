import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { canCreateServiceContract } from "@/domain/service-contract";
import { getProperty } from "@/features/properties/queries";
import { createServiceContractAction } from "@/features/service-contracts/actions";
import { ServiceContractForm } from "@/features/service-contracts/components/service-contract-form";
import { listContactOptions } from "@/features/service-contracts/queries";
import { listTenantOptions } from "@/features/tenants/queries";

export const dynamic = "force-dynamic";

export default async function NewServiceContractPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await getProperty(id);
  const back = `/inmuebles/${id}?pestana=servicios`;
  // R-SRV-20: un inmueble archivado no admite contratos de servicio nuevos.
  if (!canCreateServiceContract(p)) redirect(back);
  const [tenants, contacts] = await Promise.all([listTenantOptions(), listContactOptions()]);

  return (
    <main className="flex flex-col gap-4">
      <Link href={back} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> <span data-sensitive>{p.alias}</span>
      </Link>
      <h1 className="font-display text-2xl font-semibold">Nuevo contrato de servicio</h1>
      <ServiceContractForm
        action={createServiceContractAction.bind(null, id)}
        initial={{
          serviceType: "",
          provider: "",
          contractNumber: "",
          holder: "owner",
          tenantId: "",
          holderName: "",
          contactId: "",
          referenceAmount: "",
          periodicity: "",
          startDate: "",
          endDate: "",
          renewalDate: "",
          documentUrl: "",
          notes: "",
        }}
        tenants={tenants}
        contacts={contacts}
        submitLabel="Guardar contrato"
        cancelHref={back}
      />
    </main>
  );
}
