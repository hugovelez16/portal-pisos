import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { periodLabel, periodValue, shiftPeriod, type Period } from "@/domain/summary";
import { cn } from "@/lib/utils";
import { todayInSpain } from "@/features/transactions/options";

export function summaryHref(period: Period, propertyId?: string | null): string {
  const params = new URLSearchParams({ periodo: period.kind === "year" ? "anio" : "mes", fecha: periodValue(period) });
  if (propertyId) params.set("inmueble", propertyId);
  return `/resumen?${params.toString()}`;
}

const itemClass = "inline-flex h-7 items-center justify-center rounded-md px-3 text-sm font-medium";

/** Selector Mes/Año y flechas del periodo anterior y siguiente. */
export function PeriodNav({ period, propertyId }: { period: Period; propertyId: string | null }) {
  // Del año al mes: el mes en curso si el año es el actual; si no, enero.
  const today = todayInSpain();
  const currentMonth = Number(today.slice(0, 4)) === period.year ? Number(today.slice(5, 7)) : 1;
  const asMonth: Period = period.kind === "month" ? period : { kind: "month", year: period.year, month: currentMonth };
  const asYear: Period = { kind: "year", year: period.year };
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div role="group" aria-label="Tipo de periodo" className="inline-flex rounded-lg bg-muted p-1">
        <Link href={summaryHref(asMonth, propertyId)} aria-current={period.kind === "month" ? "true" : undefined} className={cn(itemClass, period.kind === "month" && "bg-background shadow-sm")}>
          Mes
        </Link>
        <Link href={summaryHref(asYear, propertyId)} aria-current={period.kind === "year" ? "true" : undefined} className={cn(itemClass, period.kind === "year" && "bg-background shadow-sm")}>
          Año
        </Link>
      </div>
      <div className="inline-flex items-center rounded-md border bg-card">
        <Link href={summaryHref(shiftPeriod(period, -1), propertyId)} aria-label={period.kind === "year" ? "Año anterior" : "Mes anterior"} className="inline-flex size-9 items-center justify-center rounded-l-md hover:bg-accent">
          <ChevronLeft className="size-4" />
        </Link>
        <span className="px-3 text-sm font-medium">{periodLabel(period)}</span>
        <Link href={summaryHref(shiftPeriod(period, 1), propertyId)} aria-label={period.kind === "year" ? "Año siguiente" : "Mes siguiente"} className="inline-flex size-9 items-center justify-center rounded-r-md hover:bg-accent">
          <ChevronRight className="size-4" />
        </Link>
      </div>
    </div>
  );
}
