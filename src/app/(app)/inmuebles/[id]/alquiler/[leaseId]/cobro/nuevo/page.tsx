import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { duplicateLines, validateLeaseProperty, type CollectionLine } from "@/domain/rent-collection";
import { canModifyTransactions, centsToInput, formatCents, isValidDate } from "@/domain/transaction";
import { findTemplate } from "@/features/recurring/queries";
import { listLeases } from "@/features/leases/queries";
import { getProperty } from "@/features/properties/queries";
import { createCollectionAction } from "@/features/rent-collections/actions";
import { CollectionForm, type CollectionFormValues } from "@/features/rent-collections/components/collection-form";
import { findCollection, listSourceExpenses } from "@/features/rent-collections/queries";
import { todayInSpain } from "@/features/transactions/options";
import type { ServiceType } from "@/domain/lease";
import { linksToFormValue } from "@/domain/links";

export const dynamic = "force-dynamic";

export default async function NewCollectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; leaseId: string }>;
  searchParams: Promise<{ duplicar?: string; recurrente?: string; fecha?: string; notas?: string }>;
}) {
  const { id, leaseId } = await params;
  const { duplicar, recurrente, fecha, notas } = await searchParams;
  const p = await getProperty(id);
  const back = `/inmuebles/${id}?pestana=alquiler`;
  // R-MOV-14: un inmueble archivado no admite cobros nuevos.
  if (!canModifyTransactions(p)) redirect(back);
  // R-MOV-10, R-MOV-03: contrato propio y del mismo inmueble; si no, 404.
  const lease = (await listLeases(id)).find((row) => row.id === leaseId);
  if (!lease || validateLeaseProperty(lease, p.id) !== null) notFound();

  let initial: CollectionFormValues = {
    date: todayInSpain(),
    // R-ALQ-12: la renta base se propone con la del contrato.
    baseAmount: centsToInput(lease.baseRentCents),
    links: "[]",
    notes: "",
    lines: [],
  };
  // R-MOV-26, R-MOV-28: duplicar copia las lineas sin factura de origen.
  const source = duplicar ? await findCollection(duplicar) : null;
  if (source && source.transaction.leaseId === leaseId) {
    const copied = duplicateLines(
      source.lines.map((line): CollectionLine => ({
        lineType: line.lineType as CollectionLine["lineType"],
        amountCents: line.amountCents,
        serviceType: (line.serviceType as ServiceType | null) ?? null,
        sourceExpenseId: line.sourceExpenseId,
      })),
    );
    const base = copied.find((line) => line.lineType === "baseRent");
    initial = {
      date: source.transaction.date,
      baseAmount: centsToInput(base?.amountCents ?? lease.baseRentCents),
      // R-ENL-10: duplicar copia los enlaces.
      links: linksToFormValue(source.transaction.links),
      notes: source.transaction.notes ?? "",
      lines: copied
        .filter((line) => line.lineType === "passThrough")
        .map((line) => ({ serviceType: line.serviceType ?? "", sourceExpenseId: "", amount: centsToInput(line.amountCents) })),
    };
  }
  // R-REC-24: confirmar una plantilla de alquiler abre el cobro con una sola linea de renta base,
  // la vigente del contrato, en la fecha de la ocurrencia. La action comprueba que siga pendiente.
  const template = !source && recurrente && fecha && isValidDate(fecha) ? await findTemplate(recurrente) : null;
  const recurring = template && template.leaseId === leaseId ? template : null;
  if (recurring && fecha) {
    initial = { ...initial, date: fecha, notes: recurring.notes ?? "" };
  }
  // R-MOV-44: el alta de movimiento abre el cobro con la fecha y las notas ya escritas.
  if (!source && !recurring) {
    initial = { ...initial, date: fecha && isValidDate(fecha) ? fecha : initial.date, notes: notas?.trim() ?? initial.notes };
  }
  const expenses = await listSourceExpenses(id);

  return (
    <main className="flex flex-col gap-4">
      <Link href={back} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> <span data-sensitive>{p.alias}</span>
      </Link>
      <div>
        <h1 className="font-display text-3xl font-semibold">
          {recurring ? "Confirmar cobro recurrente" : source ? "Duplicar cobro" : "Nuevo cobro"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Contrato de <span data-sensitive>{lease.tenantName}</span>. Categoría: Alquiler. Lo que paga el inquilino: la renta base y los suministros que le repercutes.
        </p>
      </div>
      <CollectionForm
        action={createCollectionAction.bind(null, id, leaseId)}
        initial={initial}
        serviceTypes={lease.passThroughServiceTypes}
        expenses={expenses}
        baseRentHint={`Del contrato: ${formatCents(lease.baseRentCents)} al mes. Siempre hay una y solo una.`}
        submitLabel="Guardar cobro"
        cancelHref={back}
        contractHref={`/inmuebles/${id}/alquiler/${leaseId}/editar`}
        hiddenFields={recurring && fecha ? { recurringTemplateId: recurring.id, recurringDate: fecha } : undefined}
      />
    </main>
  );
}
