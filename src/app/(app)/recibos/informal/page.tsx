import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { formatDate } from "@/components/ui/detail";
import { formatCents } from "@/domain/transaction";
import { requireModule, requireUser } from "@/server/auth/authorization";
import { parseInformalReceipt, type InformalField } from "@/modules/recibos/informal";
import { PrintButton } from "./print-button";

export const dynamic = "force-dynamic";

const FIELDS: InformalField[] = ["fecha", "importe", "asunto", "paga", "cobra"];

/**
 * Hoja del recibo informal (R-RCB-09, R-RCB-10): A7 (74 x 105 mm) con `@page { size: A7 }` y recuadro de firma.
 * Los datos viajan en la URL y no se guarda nada. Con datos invalidos vuelve al formulario.
 */
export default async function InformalReceiptPage({ searchParams }: { searchParams: Promise<Partial<Record<InformalField, string>>> }) {
  const actor = await requireUser();
  await requireModule(actor, "recibos"); // R-RCB-01
  const params = await searchParams;
  const parsed = parseInformalReceipt(params);
  if (!parsed.ok) {
    const back = new URLSearchParams({ revisar: "1" });
    for (const f of FIELDS) if (params[f] !== undefined) back.set(f, params[f]);
    redirect(`/recibos/informal/nuevo?${back.toString()}`);
  }
  const { date, amountCents, subject, payer, issuer } = parsed.value;

  return (
    <main className="flex flex-col gap-4">
      <style>{`
        @page { size: A7; margin: 0; }
        @media print {
          body * { visibility: hidden; }
          .receipt-a7, .receipt-a7 * { visibility: visible; }
          .receipt-a7 { position: fixed; inset: 0; border: 0; }
        }
      `}</style>
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/recibos" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Recibos
        </Link>
        <PrintButton />
      </div>
      <article
        aria-label="Recibo"
        className="receipt-a7 flex flex-col gap-2 overflow-hidden border border-border bg-white p-4 text-[11px] leading-snug text-black"
        style={{ width: "74mm", height: "105mm" }}
      >
        <h1 className="text-sm font-bold uppercase tracking-wide">Recibo</h1>
        <p>
          <span className="font-semibold">Fecha:</span> {formatDate(date)}
        </p>
        <p className="text-base font-bold" data-testid="receipt-amount">
          {formatCents(amountCents)}
        </p>
        <p>
          <span className="font-semibold">Asunto:</span> {subject}
        </p>
        <p>
          <span className="font-semibold">Paga:</span> {payer}
        </p>
        <p>
          <span className="font-semibold">Cobra:</span> {issuer}
        </p>
        <div className="mt-auto h-16 rounded border border-black p-1 text-[9px]">Firma</div>
      </article>
    </main>
  );
}
