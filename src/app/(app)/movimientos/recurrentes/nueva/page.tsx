import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { formatCents } from "@/domain/transaction";
import { createTemplateAction } from "@/features/recurring/actions";
import { TemplateForm } from "@/features/recurring/components/template-form";
import { emptyTemplateValues, prefillFromLease, prefillFromServiceContract } from "@/features/recurring/queries";
import { findLease } from "@/features/leases/queries";
import { findProperty } from "@/features/properties/queries";
import { loadFormOptions, todayInSpain } from "@/features/transactions/options";

export const dynamic = "force-dynamic";

/**
 * Alta de plantilla. R-REC-27: `?contrato=` prellena desde un contrato de servicio. R-REC-28:
 * `?alquiler=` prellena desde un contrato de alquiler vigente. `?inmueble=` fija el inmueble.
 */
export default async function NewTemplatePage({
  searchParams,
}: {
  searchParams: Promise<{ inmueble?: string; contrato?: string; alquiler?: string }>;
}) {
  const { inmueble, contrato, alquiler } = await searchParams;
  const today = todayInSpain();
  const options = await loadFormOptions();
  const fromService = contrato ? await prefillFromServiceContract(contrato, today) : null;
  const fromLease = !fromService && alquiler ? await prefillFromLease(alquiler, today) : null;
  let initial = fromService ?? fromLease ?? emptyTemplateValues(today);
  if (!fromService && !fromLease && inmueble && (await findProperty(inmueble))) initial = { ...initial, propertyId: inmueble };
  const lease = fromLease ? await findLease(fromLease.leaseId) : null;

  return (
    <main className="flex flex-col gap-4">
      <Link href="/movimientos/recurrentes" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Apuntes recurrentes
      </Link>
      <h1 className="font-display text-2xl font-semibold">{fromLease ? "Cobro recurrente del alquiler" : "Nueva plantilla recurrente"}</h1>
      <TemplateForm
        action={createTemplateAction}
        initial={initial}
        properties={options.properties}
        categories={options.categories}
        contracts={options.contracts}
        lockProperty={Boolean(fromLease)}
        leaseSummary={lease ? `${formatCents(lease.baseRentCents)} al mes` : undefined}
        submitLabel="Guardar plantilla"
        cancelHref="/movimientos/recurrentes"
      />
    </main>
  );
}
