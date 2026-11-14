import Link from "next/link";
import { DeletionCancelledBanner } from "@/features/account/components/deletion-cancelled-banner";
import { monthName, summarize, summarizeByProperty } from "@/domain/summary";
import { NoticeList } from "@/features/notices/components/notice-list";
import { PendingList } from "@/features/recurring/components/pending-list";
import { listPending } from "@/features/recurring/queries";
import { listNotices } from "@/features/notices/queries";
import { PropertyTable } from "@/features/summary/components/property-table";
import { summaryHref } from "@/features/summary/components/period-nav";
import { TotalsCards } from "@/features/summary/components/totals-cards";
import { listSummaryProperties, listSummaryTransactions } from "@/features/summary/queries";
import { todayInSpain } from "@/features/transactions/options";
import { requireUser } from "@/server/auth/authorization";

export const dynamic = "force-dynamic";

export default async function PanelPage() {
  const current = await requireUser();
  const today = todayInSpain();
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7));
  const [transactions, properties, { notices, days }, pending] = await Promise.all([
    listSummaryTransactions(year),
    listSummaryProperties(),
    listNotices(),
    listPending(),
  ]);
  const active = properties.filter((p) => p.archivedAt === null).length;
  const archived = properties.length - active;

  if (properties.length === 0) {
    return (
      <main className="flex flex-col gap-3">
        <DeletionCancelledBanner />
        <h1 className="font-display text-2xl font-semibold">Hola, <span data-sensitive>{current.name}</span></h1>
        <p className="text-sm text-muted-foreground">Empieza por tu primer piso.</p>
        <p>
          <Link className="text-primary underline" href="/inmuebles/nuevo">Añadir inmueble</Link>
        </p>
      </main>
    );
  }

  const monthPeriod = { kind: "month", year, month } as const;
  const yearPeriod = { kind: "year", year } as const;
  const { rows, total } = summarizeByProperty(transactions, properties, yearPeriod);

  return (
    <main className="flex flex-col gap-6">
      <DeletionCancelledBanner />
      <div>
        <h1 className="font-display text-2xl font-semibold">Hola, <span data-sensitive>{current.name}</span></h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {active} {active === 1 ? "inmueble activo" : "inmuebles activos"}
          {archived > 0 ? `, ${archived} ${archived === 1 ? "archivado" : "archivados"}` : ""}.
        </p>
      </div>

      <PendingList pending={pending} />
      <NoticeList notices={notices} days={days} />

      <section data-tour="panel-mes" className="grid gap-3" aria-label={`${monthName(month)} ${year}`}>
        <h2 className="text-sm font-medium tracking-wide text-muted-foreground uppercase">{monthName(month)} {year}</h2>
        <TotalsCards totals={summarize(transactions, monthPeriod)} title={`Totales de ${monthName(month)}`} />
      </section>

      <section className="grid gap-3" aria-label={`Año ${year}`}>
        <h2 className="text-sm font-medium tracking-wide text-muted-foreground uppercase">Año {year}</h2>
        <TotalsCards totals={summarize(transactions, yearPeriod)} title={`Totales de ${year}`} />
      </section>

      <section className="grid gap-3" aria-label="Comparativa">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-medium tracking-wide text-muted-foreground uppercase">Comparativa del año</h2>
          <Link href={summaryHref(yearPeriod)} className="text-sm text-primary underline-offset-4 hover:underline">Ver resumen</Link>
        </div>
        <PropertyTable rows={rows} total={total} hrefFor={(id) => summaryHref(yearPeriod, id)} />
      </section>
    </main>
  );
}
