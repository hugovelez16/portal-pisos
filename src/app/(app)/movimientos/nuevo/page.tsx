import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { centsToInput, isValidDate } from "@/domain/transaction";
import { findTemplate } from "@/features/recurring/queries";
import { createTransactionAction } from "@/features/transactions/actions";
import { TransactionForm, type FormValues } from "@/features/transactions/components/transaction-form";
import { loadFormOptions, todayInSpain } from "@/features/transactions/options";
import { findTransaction } from "@/features/transactions/queries";
import { findProperty } from "@/features/properties/queries";
import { linksToFormValue } from "@/domain/links";

export const dynamic = "force-dynamic";

export default async function NewTransactionPage({
  searchParams,
}: {
  searchParams: Promise<{ inmueble?: string; duplicar?: string; recurrente?: string; fecha?: string }>;
}) {
  const { inmueble, duplicar, recurrente, fecha } = await searchParams;
  const options = await loadFormOptions();
  const today = todayInSpain();
  let initial: FormValues = { propertyId: "", kind: "expense", date: today, amount: "", categoryId: "", serviceContractId: "", links: "[]", notes: "" };

  // R-MOV-26: duplicar copia los campos; el usuario cambia lo que quiera antes de guardar.
  const source = duplicar ? await findTransaction(duplicar) : null;
  // R-REC-21: confirmar una plantilla prellena el alta con la fecha de la ocurrencia; la de
  // alquiler se confirma como cobro (R-REC-24). La action comprueba que siga pendiente (R-REC-22).
  const template = recurrente && fecha && isValidDate(fecha) ? await findTemplate(recurrente) : null;
  const recurring = template && template.leaseId === null && template.amountCents !== null ? template : null;
  if (recurring && fecha) {
    initial = {
      propertyId: recurring.propertyId,
      kind: recurring.kind as "income" | "expense",
      date: fecha,
      amount: centsToInput(recurring.amountCents!),
      categoryId: recurring.categoryId,
      serviceContractId: recurring.serviceContractId ?? "",
      links: "[]",
      notes: recurring.notes ?? "",
    };
  } else if (source) {
    initial = {
      propertyId: source.propertyId,
      kind: source.kind as "income" | "expense",
      date: source.date,
      amount: centsToInput(source.amountCents),
      categoryId: source.categoryId,
      serviceContractId: source.serviceContractId ?? "",
      // R-ENL-10: duplicar copia los enlaces.
      links: linksToFormValue(source.links),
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
      <h1 className="font-display text-2xl font-semibold">
        {recurring ? "Confirmar apunte recurrente" : source ? "Duplicar movimiento" : "Nuevo movimiento"}
      </h1>
      {recurring ? (
        <p className="text-sm text-muted-foreground">Revisa los datos y guarda para apuntarlo. Puedes cambiar cualquier campo.</p>
      ) : null}
      <TransactionForm
        action={createTransactionAction}
        initial={initial}
        properties={options.properties}
        categories={options.categories}
        contracts={options.contracts}
        leases={options.leases}
        submitLabel="Guardar movimiento"
        cancelHref="/movimientos"
        hiddenFields={
          recurring && fecha
            ? { recurringTemplateId: recurring.id, recurringDate: fecha }
            : source
              ? { source: "duplicate" }
              : undefined
        }
      />
    </main>
  );
}
