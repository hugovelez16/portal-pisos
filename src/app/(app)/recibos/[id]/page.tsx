import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatDate } from "@/components/ui/detail";
import { centsToInput } from "@/domain/transaction";
import { amountInWords } from "@/modules/recibos/amount-words";
import { VoidButton } from "@/modules/recibos/components/void-button";
import { formatReceiptNumber } from "@/modules/recibos/formal";
import { findReceipt } from "@/modules/recibos/receipts";
import { PrintButton } from "../informal/print-button";
import { requireModule, requireUser } from "@/server/auth/authorization";

export const dynamic = "force-dynamic";

/**
 * Recibo formal (R-RCB-22, R-RCB-25): hoja A4 con Imprimir y Anular. R-RCB-03: el de otro usuario es 404.
 * R-RCB-17: no hay ninguna accion de editar ni borrar.
 */
export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requireUser();
  await requireModule(actor, "recibos"); // R-RCB-01
  const { id } = await params;
  const r = await findReceipt(id);
  if (!r) notFound();
  const voided = r.voidedAt !== null;
  const amount = `${centsToInput(r.amountCents)} EUR`;

  return (
    <main className="flex flex-col gap-4">
      <style>{`
        @page { size: A4; margin: 0; }
        @media print {
          body * { visibility: hidden; }
          .receipt-a4, .receipt-a4 * { visibility: visible; }
          .receipt-a4 { position: fixed; inset: 0; border: 0; width: 210mm !important; height: 297mm !important; }
        }
      `}</style>
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/recibos" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Recibos
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <PrintButton />
          {voided ? null : <VoidButton id={r.id} />}
        </div>
      </div>
      <article
        aria-label="Recibo formal"
        className="receipt-a4 relative mx-auto flex w-full max-w-[210mm] flex-col gap-6 overflow-hidden border border-border bg-white p-10 text-sm leading-relaxed text-black"
        style={{ minHeight: "297mm" }}
      >
        {voided ? (
          <p aria-label="Anulado" className="pointer-events-none absolute right-10 top-40 -rotate-12 rounded border-4 border-red-600 px-4 py-1 text-4xl font-bold uppercase text-red-600">
            Anulado
          </p>
        ) : null}
        <header className="flex items-start justify-between gap-4 border-b border-black pb-4">
          <h1 className="text-2xl font-bold uppercase tracking-wide">Recibo</h1>
          <div className="text-right">
            <p className="text-xl font-bold" data-testid="receipt-number">{formatReceiptNumber(r.number)}</p>
            <p>Fecha: {formatDate(r.issueDate)}</p>
            <p>Periodo: {r.period}</p>
          </div>
        </header>
        <p className="text-base" data-testid="receipt-statement">
          Recibí de <strong>{r.payerNames}</strong>
          {r.payerIds ? <> (NIF {r.payerIds})</> : null} la cantidad de <strong>{amount}</strong> ({amountInWords(r.amountCents)}).
        </p>
        <dl className="grid gap-2">
          <div>
            <dt className="font-semibold">Concepto</dt>
            <dd>{r.concept}</dd>
          </div>
          <div>
            <dt className="font-semibold">Inmueble</dt>
            <dd>{r.propertyAddress}</dd>
          </div>
        </dl>
        <section aria-label="Quien cobra">
          <h2 className="font-semibold">Quien cobra</h2>
          <p>{r.issuerName}</p>
          <p>NIF {r.issuerId}</p>
          <p>{r.issuerAddress}</p>
        </section>
        <div className="mt-auto h-40 rounded border border-black p-2 text-xs">Firma</div>
      </article>
    </main>
  );
}
