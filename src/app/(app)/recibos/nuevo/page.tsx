import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { todayInSpain } from "@/features/transactions/options";
import { isIssuerComplete } from "@/modules/recibos/formal";
import { FormalReceiptForm } from "@/modules/recibos/components/formal-form";
import { findFormalPrefill, getIssuer, type FormalPrefill } from "@/modules/recibos/receipts";
import { requireModule, requireUser } from "@/server/auth/authorization";

export const dynamic = "force-dynamic";

/**
 * Recibo formal (R-RCB-05, R-RCB-07, R-RCB-12): el formulario sale relleno desde un cobro (`?cobro=`) o en
 * blanco. Sin datos para recibos avisa con un enlace a Ajustes.
 */
export default async function NewReceiptPage({ searchParams }: { searchParams: Promise<{ cobro?: string }> }) {
  const actor = await requireUser();
  await requireModule(actor, "recibos"); // R-RCB-01
  const { cobro } = await searchParams;
  let initial: FormalPrefill = { fecha: todayInSpain(), periodo: "", importe: "", concepto: "", paga: "", nifs: "", inmueble: "" };
  if (cobro) {
    const prefill = await findFormalPrefill(cobro);
    if (!prefill) notFound(); // R-RCB-03, R-RCB-04
    initial = prefill;
  }
  const issuer = await getIssuer();

  return (
    <main className="flex flex-col gap-4">
      <div>
        <Link href="/recibos" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Recibos
        </Link>
        <h1 className="mt-2 font-display text-3xl font-semibold">Nuevo recibo formal</h1>
        <p className="mt-1 text-sm text-muted-foreground">Se guarda con un número correlativo y no se puede editar ni borrar; solo anular.</p>
      </div>
      <FormalReceiptForm initial={initial} cobro={cobro ?? null} issuerReady={isIssuerComplete(issuer)} />
    </main>
  );
}
