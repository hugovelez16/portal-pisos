import Link from "next/link";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/components/ui/detail";
import { formatCents } from "@/domain/transaction";
import { formatReceiptNumber } from "@/modules/recibos/formal";
import { findReceiptsView } from "@/modules/recibos/view";
import { requireModule, requireUser } from "@/server/auth/authorization";

export const dynamic = "force-dynamic";

/** R-RCB-24: lista de recibos formales del usuario, con filtro por inmueble. R-RCB-01: exige el modulo. */
export default async function ReceiptsPage({ searchParams }: { searchParams: Promise<{ inmueble?: string }> }) {
  const actor = await requireUser();
  await requireModule(actor, "recibos");
  const { inmueble } = await searchParams;
  const { rows, addresses } = await findReceiptsView(inmueble);

  return (
    <main className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold">Recibos</h1>
          <p className="mt-1 text-sm text-muted-foreground">Recibos formales numerados. Una vez emitidos no se editan: si hay un error, se anulan.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link href="/recibos/nuevo">Nuevo recibo formal</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/recibos/informal/nuevo">Recibo informal</Link>
          </Button>
        </div>
      </div>
      {addresses.length > 0 ? (
        <form method="get" className="flex flex-wrap items-end gap-2">
          <div className="grid gap-1.5">
            <label htmlFor="inmueble" className="text-sm font-medium">Inmueble</label>
            <select id="inmueble" name="inmueble" defaultValue={inmueble ?? ""} className="h-9 rounded-md border border-input bg-background px-3 text-sm">
              <option value="">Todos</option>
              {addresses.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </div>
          <Button type="submit" variant="outline" size="sm">Filtrar</Button>
        </form>
      ) : null}
      {rows.length === 0 ? (
        <p className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">Todavía no has emitido ningún recibo formal.</p>
      ) : (
        <ul aria-label="Recibos" className="divide-y divide-border rounded-xl border border-border bg-card text-card-foreground">
          {rows.map((r) => (
            <li key={r.id}>
              <Link href={`/recibos/${r.id}`} className="grid gap-1 p-4 text-sm hover:bg-muted/50 sm:grid-cols-[6rem_8rem_1fr_8rem_6rem] sm:items-center">
                <span className="font-semibold">{formatReceiptNumber(r.number)}</span>
                <span>{formatDate(r.issueDate)}</span>
                <span className="min-w-0 truncate">{r.payerNames}</span>
                <span data-sensitive className="font-semibold tabular-nums">{formatCents(r.amountCents)}</span>
                <span className={r.voidedAt ? "text-destructive" : "text-muted-foreground"}>{r.voidedAt ? "Anulado" : "Emitido"}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
