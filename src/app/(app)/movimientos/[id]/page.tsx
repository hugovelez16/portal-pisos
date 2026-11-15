import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge, DetailHeader, DetailItem, DetailSection, formatDate } from "@/components/ui/detail";
import { DocumentLink } from "@/components/ui/document-link";
import { canModifyTransactions, formatCents } from "@/domain/transaction";
import { listEnabledModuleCodes } from "@/features/modules/queries";
import { findCollection } from "@/features/rent-collections/queries";
import { findTransactionDetail } from "@/features/transactions/queries";
import { KIND_LABELS, SERVICE_TYPE_LABELS } from "@/lib/labels";
import { isModuleEnabled } from "@/modules/enabled";
import { MODULE_REGISTRY } from "@/modules/registry";
import { formatReceiptNumber } from "@/modules/recibos/formal";
import { listReceiptsForTransaction } from "@/modules/recibos/receipts";
import { requireUser } from "@/server/auth/authorization";

export const dynamic = "force-dynamic";

/** R-MOV-04: el movimiento de otro usuario responde 404 igual que uno inexistente. R-MOV-14: con el inmueble archivado no hay Editar. */
export default async function TransactionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const detail = await findTransactionDetail(id);
  if (!detail) notFound();
  const { transaction: t } = detail;
  // R-MOV-15 a R-MOV-21: el cobro se desglosa en lineas (renta base y suministros repercutidos).
  const lines = t.leaseId ? ((await findCollection(t.id))?.lines ?? []) : [];
  // R-MOD-19, R-MOD-20, R-RCB-08: los botones de un modulo en este slot solo salen con el modulo activo.
  const enabledModules = t.leaseId ? await listEnabledModuleCodes(await requireUser()) : [];
  const moduleActions = Object.entries(MODULE_REGISTRY)
    .filter(([code]) => isModuleEnabled(enabledModules, code))
    .flatMap(([, definition]) => definition.pageActions.filter((a) => a.slot === "cobro-detalle"))
    .map((a) => ({ label: a.label, href: a.href.replace("{id}", t.id) }));
  // R-RCB-26: enlaces a los recibos formales del cobro, si los hay y el modulo esta activo.
  const receipts = t.leaseId && isModuleEnabled(enabledModules, "recibos") ? await listReceiptsForTransaction(t.id) : [];
  const editable = canModifyTransactions({ archivedAt: detail.propertyArchived ? new Date() : null });
  // R-MOV-15: un cobro se edita en su pantalla.
  const editHref = t.leaseId ? `/inmuebles/${t.propertyId}/alquiler/${t.leaseId}/cobro/${t.id}/editar` : `/movimientos/${t.id}/editar`;

  return (
    <main className="flex flex-col gap-4">
      <DetailHeader
        backHref="/movimientos"
        backLabel="Movimientos"
        title={`Movimiento: ${detail.categoryName}`}
        badges={detail.propertyArchived ? <Badge>Inmueble archivado</Badge> : undefined}
        editHref={editable ? editHref : null}
      />
      <DetailSection title="Datos">
        <DetailItem label="Tipo" value={t.leaseId ? "Cobro de alquiler" : KIND_LABELS[t.kind as "income" | "expense"]} />
        <DetailItem label="Fecha" value={formatDate(t.date)} />
        <DetailItem label="Importe" value={formatCents(t.amountCents)} />
        <DetailItem label="Categoría" value={detail.categoryName} />
        <DetailItem label="Inmueble" value={detail.propertyAlias} href={`/inmuebles/${t.propertyId}`} />
        {t.leaseId ? (
          <DetailItem label="Contrato de alquiler" value={detail.tenantName ?? "Ver contrato"} href={`/inmuebles/${t.propertyId}/alquiler/${t.leaseId}`} />
        ) : null}
        {t.serviceContractId ? (
          <DetailItem label="Contrato de servicio" value={detail.contractLabel ?? "Ver contrato"} href={`/inmuebles/${t.propertyId}/servicios/${t.serviceContractId}`} />
        ) : null}
        <div>
          <dt className="text-muted-foreground">Justificante</dt>
          <dd>{t.links.length > 0 ? <DocumentLink links={t.links} label="justificante" className="-m-2" /> : <span className="text-muted-foreground">-</span>}</dd>
        </div>
        <DetailItem wide multiline label="Notas" value={t.notes} />
      </DetailSection>
      {moduleActions.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {moduleActions.map((a) => (
            <Button key={a.href} asChild variant="outline" size="sm">
              <Link href={a.href}>{a.label}</Link>
            </Button>
          ))}
        </div>
      ) : null}
      {receipts.length > 0 ? (
        <section className="grid gap-2">
          <h2 className="font-semibold">Recibos formales</h2>
          <ul className="flex flex-wrap gap-2">
            {receipts.map((r) => (
              <li key={r.id}>
                <Link href={`/recibos/${r.id}`} className="text-sm text-primary underline-offset-4 hover:underline">
                  {formatReceiptNumber(r.number)}
                  {r.voidedAt ? " (anulado)" : ""}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {t.leaseId ? (
        <section className="grid gap-2">
          <h2 className="font-semibold">Líneas del cobro</h2>
          <ul className="divide-y divide-border rounded-xl border border-border bg-card text-card-foreground">
            {lines.map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-3 p-4 text-sm">
                <div className="min-w-0">
                  <p className="font-medium">
                    {l.lineType === "baseRent" ? "Renta base" : `Suministro: ${SERVICE_TYPE_LABELS[l.serviceType as keyof typeof SERVICE_TYPE_LABELS] ?? l.serviceType}`}
                  </p>
                  {l.sourceExpenseId ? (
                    <Link href={`/movimientos/${l.sourceExpenseId}`} className="text-primary underline-offset-4 hover:underline">
                      Ver gasto de origen
                    </Link>
                  ) : l.lineType === "passThrough" ? (
                    <span className="text-muted-foreground">Sin gasto de origen</span>
                  ) : null}
                </div>
                <p data-sensitive className="font-semibold tabular-nums">{formatCents(l.amountCents)}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
