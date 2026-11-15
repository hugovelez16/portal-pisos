import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { canModifyTransactions, centsToInput, formatCents } from "@/domain/transaction";
import { listLeases } from "@/features/leases/queries";
import { getProperty } from "@/features/properties/queries";
import { updateCollectionAction } from "@/features/rent-collections/actions";
import { CollectionForm } from "@/features/rent-collections/components/collection-form";
import { findCollection, listSourceExpenses } from "@/features/rent-collections/queries";
import { DeleteTransactionButton } from "@/features/transactions/components/delete-button";
import { linksToFormValue } from "@/domain/links";

export const dynamic = "force-dynamic";

export default async function EditCollectionPage({ params }: { params: Promise<{ id: string; leaseId: string; txId: string }> }) {
  const { id, leaseId, txId } = await params;
  const p = await getProperty(id);
  // R-MOV-04: el cobro de otro usuario, inexistente o de otro contrato responde 404.
  const collection = await findCollection(txId);
  if (!collection || collection.transaction.propertyId !== p.id || collection.transaction.leaseId !== leaseId) notFound();
  const lease = (await listLeases(id)).find((row) => row.id === leaseId);
  if (!lease) notFound();

  const back = `/inmuebles/${id}?pestana=movimientos`;
  const base = collection.lines.find((line) => line.lineType === "baseRent");
  const expenses = await listSourceExpenses(id);

  return (
    <main className="flex flex-col gap-4">
      <Link href={back} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> <span data-sensitive>{p.alias}</span>
      </Link>
      <div>
        <h1 className="font-display text-3xl font-semibold">Editar cobro</h1>
        <p className="mt-1 text-sm text-muted-foreground">Contrato de <span data-sensitive>{lease.tenantName}</span>. Categoría: Alquiler.</p>
      </div>
      {canModifyTransactions(p) ? (
        <>
          <CollectionForm
            action={updateCollectionAction.bind(null, txId)}
            initial={{
              date: collection.transaction.date,
              baseAmount: centsToInput(base?.amountCents ?? lease.baseRentCents),
              links: linksToFormValue(collection.transaction.links),
              notes: collection.transaction.notes ?? "",
              lines: collection.lines
                .filter((line) => line.lineType === "passThrough")
                .map((line) => ({
                  serviceType: line.serviceType ?? "",
                  sourceExpenseId: line.sourceExpenseId ?? "",
                  amount: centsToInput(line.amountCents),
                })),
            }}
            serviceTypes={lease.passThroughServiceTypes}
            expenses={expenses}
            baseRentHint={`Del contrato: ${formatCents(lease.baseRentCents)} al mes. Siempre hay una y solo una.`}
            submitLabel="Guardar cambios"
            cancelHref={back}
            contractHref={`/inmuebles/${id}/alquiler/${leaseId}/editar`}
          />
          <DeleteTransactionButton id={txId} />
        </>
      ) : (
        <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">
          El inmueble está archivado y sus movimientos son de solo lectura. Desarchívalo para cambiarlos.
        </p>
      )}
    </main>
  );
}
