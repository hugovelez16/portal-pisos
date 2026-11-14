import { notFound } from "next/navigation";
import { Badge, DetailHeader, DetailItem, DetailSection, formatDate } from "@/components/ui/detail";
import { DocumentLink } from "@/components/ui/document-link";
import { findContact } from "@/features/contacts/queries";
import { canModifyServiceContract, isServiceContractActive } from "@/domain/service-contract";
import { formatCents } from "@/domain/transaction";
import { getProperty } from "@/features/properties/queries";
import { findServiceContract, todayIso } from "@/features/service-contracts/queries";
import { findTenant } from "@/features/tenants/queries";
import { HOLDER_LABELS, PERIODICITY_LABELS, SERVICE_TYPE_LABELS } from "@/lib/labels";

export const dynamic = "force-dynamic";

/** R-SRV-05: el contrato de otro usuario, de otro inmueble o inexistente responde 404. R-SRV-31: con el inmueble archivado no hay Editar. */
export default async function ServiceContractDetailPage({ params }: { params: Promise<{ id: string; contractId: string }> }) {
  const { id, contractId } = await params;
  const p = await getProperty(id);
  const c = await findServiceContract(contractId);
  if (!c || c.propertyId !== p.id) notFound();
  const [tenant, contact] = await Promise.all([c.tenantId ? findTenant(c.tenantId) : null, c.contactId ? findContact(c.contactId) : null]);
  const type = SERVICE_TYPE_LABELS[c.serviceType as keyof typeof SERVICE_TYPE_LABELS] ?? c.serviceType;
  const holder =
    c.holder === "tenant" ? (
      tenant ? tenant.name : "-"
    ) : c.holder === "other" ? (
      c.holderName
    ) : null;
  const holderHref = c.holder === "tenant" && tenant ? `/inquilinos/${tenant.id}` : undefined;

  return (
    <main className="flex flex-col gap-4">
      <DetailHeader
        backHref={`/inmuebles/${id}?pestana=servicios`}
        backLabel={<span data-sensitive>{p.alias}</span>}
        title={
          <>
            {type} · <span data-sensitive>{c.provider}</span>
          </>
        }
        badges={<Badge>{isServiceContractActive(c, todayIso()) ? "Vigente" : "De baja"}</Badge>}
        editHref={canModifyServiceContract(p) ? `/inmuebles/${id}/servicios/${c.id}/editar` : null}
      />
      <DetailSection title="Contrato">
        <DetailItem label="Inmueble" value={p.alias} href={`/inmuebles/${p.id}`} />
        <DetailItem label="Tipo de servicio" value={type} />
        <DetailItem label="Proveedor" value={c.provider} />
        <DetailItem label="Contrato o póliza" value={c.contractNumber} />
        <DetailItem label="Titular" value={holder === null ? HOLDER_LABELS.owner : `${HOLDER_LABELS[c.holder as keyof typeof HOLDER_LABELS]}: ${holder}`} href={holderHref} />
        <DetailItem label="Contacto" value={contact?.name} href={contact ? `/contactos/${contact.id}` : undefined} />
        <DetailItem label="Importe de referencia" value={c.referenceAmountCents === null ? null : formatCents(c.referenceAmountCents)} />
        <DetailItem label="Periodicidad" value={c.periodicity ? PERIODICITY_LABELS[c.periodicity as keyof typeof PERIODICITY_LABELS] : null} />
        <DetailItem label="Alta" value={c.startDate ? formatDate(c.startDate) : null} />
        <DetailItem label="Baja" value={c.endDate ? formatDate(c.endDate) : null} />
        <DetailItem label="Renovación" value={c.renewalDate ? formatDate(c.renewalDate) : null} />
        <div>
          <dt className="text-muted-foreground">Documento</dt>
          <dd>{c.documentUrl ? <DocumentLink href={c.documentUrl} label="documento del contrato" className="-m-2" /> : <span className="text-muted-foreground">-</span>}</dd>
        </div>
        <DetailItem wide multiline label="Notas" value={c.notes} />
      </DetailSection>
    </main>
  );
}
