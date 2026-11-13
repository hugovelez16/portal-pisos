import { formatCents } from "@/domain/transaction";
import { cn } from "@/lib/utils";

/** Importe con signo; el neto negativo se marca en rojo. */
export function NetText({ cents, className }: { cents: number; className?: string }) {
  return (
    <span data-sensitive className={cn("tabular-nums", cents < 0 && "text-destructive", className)}>
      {cents > 0 ? "+" : ""}
      {formatCents(cents)}
    </span>
  );
}
