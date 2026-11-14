import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, DetailHeader, DetailItem, DetailSection, formatDate } from "@/components/ui/detail";
import { DocumentLink } from "@/components/ui/document-link";
import { canModifyLease, effectiveEndDate, isLeaseActive } from "@/domain/lease";
import { formatCents } from "@/domain/transaction";
import { findLease, todayIso } from "@/features/leases/queries";
import { getProperty } from "@/features/properties/queries";
import { findTenant } from "@/features/tenants/queries";
import { SERVICE_TYPE_LABELS } from "@/lib/labels";

export const dynamic = "force-dynamic";

/** R-ALQ-04, R-ALQ-05: el contrato de otro usuario, de otro inmueble o inexistente responde 404. R-ALQ-16: con el inmueble archivado no hay Editar. */
export default async function LeaseDetailPage({ params }: { params: Promise<{ id: string; leaseId: string }> }) {
  const { id, leaseId } = await params;
  const p = await getProperty(id);
  const l = await findLease(leaseId);
  if (!l || l.propertyId !== p.id) notFound();
  // R-ALQ-17: un contrato tiene de 1 a N inquilinos cotitulares.
  const tenants = (await Promise.all(l.tenantIds.map((tenantId) => findTenant(tenantId)))).filter((t) => t !== null);
  const today = todayIso();
  const status = isLeaseActive(l, today) ? "Vigente" : effectiveEndDate(l) < today ? "Finalizado" : "Futuro";

  return (
    <main className="flex flex-col gap-4">
      <DetailHeader
        backHref={`/inmuebles/${id}?pestana=alquiler`}
        backLabel={<span data-sensitive>{p.alias}</span>}
        title={<span data-sensitive>{tenants.map((t) => t.name).join(", ") || "Contrato de alquiler"}</span>}
        subtitle="Contrato de alquiler"
        badges={<Badge>{status}</Badge>}
        editHref={canModifyLease(p) ? `/inmuebles/${id}/alquiler/${l.id}/editar` : null}
      />
      <DetailSection title="Contrato">
        <DetailItem label="Inmueble" value={p.alias} href={`/inmuebles/${p.id}`} />
        <DetailItem
          wide
          label={tenants.length > 1 ? "Inquilinos" : "Inquilino"}
          value={
            tenants.length === 0
              ? null
              : tenants.map((t, i) => (
                  <span key={t.id}>
                    {i > 0 ? ", " : ""}
                    <Link href={`/inquilinos/${t.id}`} className="text-primary underline-offset-4 hover:underline">{t.name}</Link>
                  </span>
                ))
          }
        />
        <DetailItem label="Inicio" value={formatDate(l.startDate)} />
        <DetailItem label="Fin" value={formatDate(l.endDate)} />
        <DetailItem label="Rescisión" value={l.terminationDate ? formatDate(l.terminationDate) : null} />
        <DetailItem label="Renta mensual" value={formatCents(l.baseRentCents)} />
        <DetailItem label="Fianza" value={l.depositCents === null ? null : formatCents(l.depositCents)} />
        <DetailItem
          label="Suministros repercutidos"
          value={l.passThroughServiceTypes.map((type) => SERVICE_TYPE_LABELS[type as keyof typeof SERVICE_TYPE_LABELS] ?? type).join(", ")}
        />
        <div>
          <dt className="text-muted-foreground">Contrato firmado</dt>
          <dd>{l.signedContractUrl ? <DocumentLink href={l.signedContractUrl} label="contrato firmado" className="-m-2" /> : <span className="text-muted-foreground">-</span>}</dd>
        </div>
        <DetailItem wide multiline label="Notas" value={l.notes} />
      </DetailSection>
    </main>
  );
}
