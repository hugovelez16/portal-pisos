import { ArrowLeft, Plus } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { collectPending } from "@/domain/recurring";
import { PendingList } from "@/features/recurring/components/pending-list";
import { TemplateList, type TemplateListItem } from "@/features/recurring/components/template-list";
import { listTemplates } from "@/features/recurring/queries";
import { templateLabel, toPendingSource } from "@/features/recurring/state";
import { todayInSpain } from "@/features/transactions/options";

export const dynamic = "force-dynamic";

/** R-REC-02: plantillas del usuario de la sesion y sus pendientes (R-REC-18). */
export default async function RecurringTemplatesPage() {
  const rows = await listTemplates();
  const pending = collectPending(rows.map(toPendingSource), todayInSpain());
  const items: TemplateListItem[] = rows.map((row) => ({
    id: row.id,
    label: templateLabel(row),
    propertyAlias: row.propertyAlias,
    propertyArchived: row.propertyArchived,
    kind: row.kind as "income" | "expense",
    amountCents: row.amountCents,
    periodicity: row.periodicity,
    dayOfMonth: row.dayOfMonth,
    nextDate: row.nextDate,
    endDate: row.endDate,
    paused: row.paused,
  }));

  return (
    <main className="flex flex-col gap-4">
      <Link href="/movimientos" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Movimientos
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold">Apuntes recurrentes</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Plantillas que te proponen los movimientos periódicos en su fecha. Nada se apunta sin tu confirmación.
          </p>
        </div>
        <Button asChild size="sm" data-tour="recurrentes-alta">
          <Link href="/movimientos/recurrentes/nueva">
            <Plus /> Nueva plantilla
          </Link>
        </Button>
      </div>
      <PendingList pending={pending} />
      {items.length === 0 ? (
        <p data-tour="recurrentes-lista" className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">
          Aún no tienes plantillas. Crea una aquí o pulsa &quot;Hacer recurrente&quot; en un contrato de servicio o de alquiler.
        </p>
      ) : (
        <div data-tour="recurrentes-lista">
          <TemplateList items={items} />
        </div>
      )}
    </main>
  );
}
