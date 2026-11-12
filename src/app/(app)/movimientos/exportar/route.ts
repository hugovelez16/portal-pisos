import { exportFileName, transactionsToCsv } from "@/domain/transaction-csv";
import { todayInSpain } from "@/features/transactions/options";
import { listTransactionsForCsv } from "@/features/transactions/queries";
import { parseFilters } from "@/features/transactions/schema";

export const dynamic = "force-dynamic";

/**
 * R-MOV-32: CSV con exactamente los movimientos del filtro activo. La sesion y el `owner_id`
 * los resuelve `listTransactionsForCsv`; los filtros se validan con Zod y los invalidos se ignoran.
 */
export async function GET(request: Request): Promise<Response> {
  const filters = parseFilters(Object.fromEntries(new URL(request.url).searchParams));
  const rows = await listTransactionsForCsv(filters);
  return new Response(transactionsToCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${exportFileName(todayInSpain())}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
