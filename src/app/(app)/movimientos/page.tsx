import { Download, Plus, Repeat } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { TransactionForm } from "@/features/transactions/components/transaction-form";
import { FilterPanel } from "@/features/transactions/components/filter-panel";
import { TransactionList } from "@/features/transactions/components/transaction-list";
import { createTransactionAction } from "@/features/transactions/actions";
import { loadFormOptions, todayInSpain } from "@/features/transactions/options";
import { listTransactions } from "@/features/transactions/queries";
import { PendingList } from "@/features/recurring/components/pending-list";
import { listPending } from "@/features/recurring/queries";
import { parseFilters } from "@/features/transactions/schema";
import { listCategories } from "@/features/categories/queries";
import { listProperties } from "@/features/properties/queries";
import { KIND_LABELS } from "@/lib/labels";

export const dynamic = "force-dynamic";

const dateClass = "h-10 w-full rounded-md border border-input bg-transparent px-3 text-base shadow-xs md:text-sm";

export default async function TransactionsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const raw = await searchParams;
  const filters = parseFilters(raw);
  const exportParams = new URLSearchParams(Object.entries(filters).filter(([, v]) => Boolean(v)) as [string, string][]);
  const exportQuery = exportParams.size > 0 ? `?${exportParams.toString()}` : "";
  const activeFilters = Object.values(filters).filter(Boolean).length;
  const hasFilters = activeFilters > 0;
  const [rows, options, allProperties, allCategories, pending] = await Promise.all([
    listTransactions(filters),
    loadFormOptions(),
    listProperties("active").then(async (active) => [...active, ...(await listProperties("archived"))]),
    listCategories({ includeArchived: true }),
    listPending(),
  ]);
  const today = todayInSpain();

  return (
    <main className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-semibold">Movimientos</h1>
        <div className="flex flex-wrap gap-2" data-tour="movimientos-acciones">
          <Button asChild variant="outline" size="sm">
            {/* R-MOV-32: descarga exactamente los movimientos del filtro activo. */}
            <a href={`/movimientos/exportar${exportQuery}`} download>
              <Download /> Exportar CSV
            </a>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/movimientos/recurrentes">
              <Repeat /> Recurrentes
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/movimientos/nuevo">
              <Plus /> Añadir
            </Link>
          </Button>
        </div>
      </div>

      <PendingList pending={pending} />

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
              initial={{ propertyId: "", kind: "expense", date: today, amount: "", categoryId: "", serviceContractId: "", links: "[]", notes: "" }}
              properties={options.properties}
              categories={options.categories}
              submitLabel="Guardar movimiento"
              cancelHref="/movimientos"
            />
          </div>
        </details>
      )}

      <div data-tour="movimientos-filtros">
      <FilterPanel key={JSON.stringify(filters)} activeCount={activeFilters}>
        <form
          method="get"
          aria-label="Filtros"
          className="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-3 sm:items-end"
        >
          <div className="grid content-start gap-1">
            <label htmlFor="filtro-inmueble" className="text-sm font-medium">Inmueble</label>
            <Select
              id="filtro-inmueble"
              name="inmueble"
              defaultValue={filters.inmueble ?? ""}
              options={[{ value: "", label: "Todos" }, ...allProperties.map((p) => ({ value: p.id, label: p.alias }))]}
            />
          </div>
          <div className="grid content-start gap-1">
            <label htmlFor="filtro-categoria" className="text-sm font-medium">Categoría</label>
            <Select
              id="filtro-categoria"
              name="categoria"
              defaultValue={filters.categoria ?? ""}
              options={[{ value: "", label: "Todas" }, ...allCategories.map((c) => ({ value: c.id, label: c.name }))]}
            />
          </div>
          <div className="grid content-start gap-1">
            <label htmlFor="filtro-tipo" className="text-sm font-medium">Tipo</label>
            <Select
              id="filtro-tipo"
              name="tipo"
              defaultValue={filters.tipo ?? ""}
              options={[
                { value: "", label: "Todos" },
                { value: "expense", label: KIND_LABELS.expense },
                { value: "income", label: KIND_LABELS.income },
              ]}
            />
          </div>
          <div className="grid content-start gap-1">
            <label htmlFor="filtro-repercusion" className="text-sm font-medium">Repercusión</label>
            <Select
              id="filtro-repercusion"
              name="repercusion"
              defaultValue={filters.repercusion ?? ""}
              options={[
                { value: "", label: "Todos" },
                { value: "sin", label: "Sin repercutir" },
              ]}
            />
          </div>
          <div className="grid content-start gap-1">
            <label htmlFor="filtro-desde" className="text-sm font-medium">Desde</label>
            <input id="filtro-desde" type="date" name="desde" defaultValue={filters.desde ?? ""} className={dateClass} />
          </div>
          <div className="grid content-start gap-1">
            <label htmlFor="filtro-hasta" className="text-sm font-medium">Hasta</label>
            <input id="filtro-hasta" type="date" name="hasta" defaultValue={filters.hasta ?? ""} className={dateClass} />
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <Button type="submit" className="h-10">Filtrar</Button>
            {hasFilters ? (
              <Button asChild variant="outline" className="h-10">
                <Link href="/movimientos">Quitar filtros</Link>
              </Button>
            ) : null}
          </div>
        </form>
      </FilterPanel>
      </div>

      {rows.length === 0 ? (
        <p data-tour="movimientos-lista" className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">
          {hasFilters ? "Ningún movimiento coincide con el filtro." : "Aún no tienes movimientos."}
        </p>
      ) : (
        <div data-tour="movimientos-lista">
          <TransactionList rows={rows} />
        </div>
      )}
    </main>
  );
}
