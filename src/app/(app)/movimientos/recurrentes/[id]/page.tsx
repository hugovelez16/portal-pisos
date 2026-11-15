import { notFound } from "next/navigation";
import { Badge, DetailHeader, DetailItem, DetailSection, formatDate } from "@/components/ui/detail";
import { formatCents } from "@/domain/transaction";
import { findTemplate } from "@/features/recurring/queries";
import { KIND_LABELS, PERIODICITY_LABELS } from "@/lib/labels";

export const dynamic = "force-dynamic";

/** R-REC-04: la plantilla de otro usuario no existe. R-REC-26: con el inmueble archivado no hay Editar. */
export default async function TemplateDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = await findTemplate(id);
  if (!t) notFound();
  const label = t.serviceLabel ?? t.categoryName;

  return (
    <main className="flex flex-col gap-4">
      <DetailHeader
        backHref="/movimientos/recurrentes"
        backLabel="Apuntes recurrentes"
        title={<span data-sensitive>{label}</span>}
        subtitle="Plantilla recurrente"
        badges={<Badge>{t.propertyArchived ? "Inmueble archivado" : t.paused ? "Pausada" : "Activa"}</Badge>}
        editHref={t.propertyArchived ? null : `/movimientos/recurrentes/${t.id}/editar`}
      />
      <DetailSection title="Plantilla">
        <DetailItem label="Inmueble" value={t.propertyAlias} href={`/inmuebles/${t.propertyId}`} />
        <DetailItem label="Tipo" value={KIND_LABELS[t.kind as "income" | "expense"]} />
        <DetailItem label="Categoría" value={t.categoryName} />
        <DetailItem label="Importe" value={t.amountCents === null ? (t.lease ? `Renta del contrato (${formatCents(t.lease.baseRentCents)})` : "Renta del contrato") : formatCents(t.amountCents)} />
        <DetailItem label="Periodicidad" value={`${PERIODICITY_LABELS[t.periodicity as keyof typeof PERIODICITY_LABELS] ?? t.periodicity}, día ${t.dayOfMonth}`} />
        <DetailItem label="Primera fecha" value={formatDate(t.startDate)} />
        <DetailItem label="Próxima fecha" value={formatDate(t.nextDate)} />
        <DetailItem label="Fin" value={t.endDate ? formatDate(t.endDate) : "Sin fin"} />
        {t.serviceContractId ? (
          <DetailItem label="Contrato de servicio" value={t.serviceLabel ?? "Ver contrato"} href={`/inmuebles/${t.propertyId}/servicios/${t.serviceContractId}`} />
        ) : null}
        {t.leaseId ? (
          <DetailItem label="Contrato de alquiler" value={t.tenantName ?? "Ver contrato"} href={`/inmuebles/${t.propertyId}/alquiler/${t.leaseId}`} />
        ) : null}
        <DetailItem wide multiline label="Notas" value={t.notes} />
      </DetailSection>
    </main>
  );
}
