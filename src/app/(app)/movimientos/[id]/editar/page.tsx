import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { canModifyTransactions, centsToInput } from "@/domain/transaction";
import { sourceExpenseDeletionWarning } from "@/domain/rent-collection";
import { countLinesLinkedToExpense } from "@/features/rent-collections/queries";
import { findProperty } from "@/features/properties/queries";
import { updateTransactionAction } from "@/features/transactions/actions";
import { DeleteTransactionButton } from "@/features/transactions/components/delete-button";
import { TransactionForm } from "@/features/transactions/components/transaction-form";
import { loadFormOptions } from "@/features/transactions/options";
import { findTransaction } from "@/features/transactions/queries";
import { linksToFormValue } from "@/domain/links";

export const dynamic = "force-dynamic";

export default async function EditTransactionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // R-MOV-04: el movimiento de otro usuario responde 404 igual que uno inexistente.
  const current = await findTransaction(id);
  if (!current) notFound();
  // R-MOV-15: un cobro se edita en su pantalla, con sus lineas.
  if (current.leaseId) redirect(`/inmuebles/${current.propertyId}/alquiler/${current.leaseId}/cobro/${current.id}/editar`);
  const owner = await findProperty(current.propertyId);
  if (!owner) notFound();
  const options = await loadFormOptions(current.categoryId);
  // R-MOV-34: si el gasto es origen de lineas de cobro, se avisa antes de borrarlo.
  const warning = sourceExpenseDeletionWarning(await countLinesLinkedToExpense(id));

  return (
    <main className="flex flex-col gap-4">
      <Link href="/movimientos" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Movimientos
      </Link>
      <h1 className="font-display text-2xl font-semibold">Editar movimiento</h1>
      {canModifyTransactions(owner) ? (
        <>
          <TransactionForm
            action={updateTransactionAction.bind(null, id)}
            initial={{
              propertyId: current.propertyId,
              kind: current.kind as "income" | "expense",
              date: current.date,
              amount: centsToInput(current.amountCents),
              categoryId: current.categoryId,
              serviceContractId: current.serviceContractId ?? "",
              links: linksToFormValue(current.links),
              notes: current.notes ?? "",
            }}
            properties={options.properties}
            categories={options.categories}
            contracts={options.contracts}
            submitLabel="Guardar cambios"
            cancelHref="/movimientos"
          />
          <DeleteTransactionButton id={id} warning={warning} />
        </>
      ) : (
        <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">
          El inmueble está archivado y sus movimientos son de solo lectura. Desarchívalo para cambiarlos.
        </p>
      )}
    </main>
  );
}
