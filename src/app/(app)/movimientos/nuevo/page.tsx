import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { centsToInput } from "@/domain/transaction";
import { createTransactionAction } from "@/features/transactions/actions";
import { TransactionForm, type FormValues } from "@/features/transactions/components/transaction-form";
import { loadFormOptions, todayInSpain } from "@/features/transactions/options";
import { findTransaction } from "@/features/transactions/queries";
import { findProperty } from "@/features/properties/queries";

export const dynamic = "force-dynamic";

export default async function NewTransactionPage({
  searchParams,
}: {
  searchParams: Promise<{ inmueble?: string; duplicar?: string }>;
}) {
  const { inmueble, duplicar } = await searchParams;
  const options = await loadFormOptions();
  const today = todayInSpain();
  let initial: FormValues = { propertyId: "", kind: "expense", date: today, amount: "", categoryId: "", serviceContractId: "", receiptUrl: "", notes: "" };

  // R-MOV-26: duplicar copia los campos; el usuario cambia lo que quiera antes de guardar.
  const source = duplicar ? await findTransaction(duplicar) : null;
  if (source) {
    initial = {
      propertyId: source.propertyId,
      kind: source.kind as "income" | "expense",
      date: source.date,
      amount: centsToInput(source.amountCents),
      categoryId: source.categoryId,
      serviceContractId: source.serviceContractId ?? "",
      receiptUrl: source.receiptUrl ?? "",
      notes: source.notes ?? "",
    };
  } else if (inmueble && (await findProperty(inmueble))) {
    initial.propertyId = inmueble;
  }

  return (
    <main className="flex flex-col gap-4">
      <Link href="/movimientos" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Movimientos
      </Link>
      <h1 className="font-display text-2xl font-semibold">{source ? "Duplicar movimiento" : "Nuevo movimiento"}</h1>
      <TransactionForm
        action={createTransactionAction}
        initial={initial}
        properties={options.properties}
        categories={options.categories}
        contracts={options.contracts}
        submitLabel="Guardar movimiento"
        cancelHref="/movimientos"
      />
    </main>
  );
}
