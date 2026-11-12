import { Download, Plus } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { TransactionForm } from "@/features/transactions/components/transaction-form";
import { TransactionList } from "@/features/transactions/components/transaction-list";
import { createTransactionAction } from "@/features/transactions/actions";
import { loadFormOptions, todayInSpain } from "@/features/transactions/options";
import { listTransactions } from "@/features/transactions/queries";
import { parseFilters } from "@/features/transactions/schema";
import { listCategories } from "@/features/categories/queries";
import { listProperties } from "@/features/properties/queries";
import { KIND_LABELS } from "@/lib/labels";

export const dynamic = "force-dynamic";

const selectClass = "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs";

export default async function TransactionsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const raw = await searchParams;
  const filters = parseFilters(raw);
  const exportParams = new URLSearchParams(Object.entries(filters).filter(([, v]) => Boolean(v)) as [string, string][]);
  const exportQuery = exportParams.size > 0 ? `?${exportParams.toString()}` : "";
  const hasFilters = Object.values(filters).some(Boolean);
  const [rows, options, allProperties, allCategories] = await Promise.all([
    listTransactions(filters),
    loadFormOptions(),
    listProperties("active").then(async (active) => [...active, ...(await listProperties("archived"))]),
    listCategories({ includeArchived: true }),
  ]);
  const today = todayInSpain();

  return (
    <main className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-semibold">Movimientos</h1>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            {/* R-MOV-32: descarga exactamente los movimientos del filtro activo. */}
            <a href={`/movimientos/exportar${exportQuery}`} download>
              <Download /> Exportar CSV
            </a>
          </Button>
          <Button asChild size="sm">
            <Link href="/movimientos/nuevo">
              <Plus /> Añadir
            </Link>
          </Button>
        </div>
      </div>

      {options.properties.length === 0 ? (
        <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">
          Para apuntar un movimiento necesitas un inmueble. <Link className="underline" href="/inmuebles/nuevo">Añade el primero</Link>.
        </p>
      ) : (
        <details className="rounded-xl border bg-card p-4">
          <summary className="cursor-pointer text-sm font-medium">Apunte rápido</summary>
          <div className="mt-4">
            <TransactionForm
              compact
              action={createTransactionAction}
              initial={{ propertyId: "", kind: "expense", date: today, amount: "", categoryId: "", serviceContractId: "", receiptUrl: "", notes: "" }}
              properties={options.properties}
              categories={options.categories}
              submitLabel="Guardar movimiento"
              cancelHref="/movimientos"
            />
          </div>
        </details>
      )}

      <form key={JSON.stringify(filters)} method="get" aria-label="Filtros" className="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-3">
        <label className="grid gap-1 text-sm font-medium">
          Inmueble
          <select name="inmueble" defaultValue={filters.inmueble ?? ""} className={selectClass}>
            <option value="">Todos</option>
            {allProperties.map((p) => (
              <option key={p.id} value={p.id}>{p.alias}</option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-medium">
          Categoría
          <select name="categoria" defaultValue={filters.categoria ?? ""} className={selectClass}>
            <option value="">Todas</option>
            {allCategories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-medium">
          Tipo
          <select name="tipo" defaultValue={filters.tipo ?? ""} className={selectClass}>
            <option value="">Todos</option>
            <option value="expense">{KIND_LABELS.expense}</option>
            <option value="income">{KIND_LABELS.income}</option>
          </select>
        </label>
        <label className="grid gap-1 text-sm font-medium">
          Desde
          <input type="date" name="desde" defaultValue={filters.desde ?? ""} className={selectClass} />
        </label>
        <label className="grid gap-1 text-sm font-medium">
          Hasta
          <input type="date" name="hasta" defaultValue={filters.hasta ?? ""} className={selectClass} />
        </label>
        <div className="flex items-end gap-2">
          <Button type="submit" size="sm">Filtrar</Button>
          {hasFilters ? (
            <Button asChild variant="outline" size="sm">
              <Link href="/movimientos">Quitar filtros</Link>
            </Button>
          ) : null}
        </div>
      </form>

      {rows.length === 0 ? (
        <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">
          {hasFilters ? "Ningún movimiento coincide con el filtro." : "Aún no tienes movimientos."}
        </p>
      ) : (
        <TransactionList rows={rows} />
      )}
    </main>
  );
}
