import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { todayInSpain } from "@/features/transactions/options";
import { requireModule, requireUser } from "@/server/auth/authorization";
import { parseInformalReceipt, type InformalField } from "@/modules/recibos/informal";
import { findReceiptPrefill } from "@/modules/recibos/queries";

export const dynamic = "force-dynamic";

type Params = { cobro?: string; revisar?: string } & Partial<Record<InformalField, string>>;

/**
 * Recibo informal (R-RCB-05 a R-RCB-11): el formulario sale relleno desde un cobro (`?cobro=`) o en blanco,
 * y todo se puede retocar. No se guarda nada: el formulario es un GET que abre la hoja A7.
 */
export default async function ReceiptFormPage({ searchParams }: { searchParams: Promise<Params> }) {
  const actor = await requireUser();
  await requireModule(actor, "recibos"); // R-RCB-01
  const params = await searchParams;

  let values = { fecha: todayInSpain(), importe: "", asunto: "", paga: "", cobra: actor.name };
  if (params.cobro) {
    const prefill = await findReceiptPrefill(params.cobro);
    if (!prefill) notFound(); // R-RCB-03, R-RCB-04
    values = prefill;
  }
  // Al volver de la hoja con datos invalidos se conserva lo escrito.
  if (params.revisar) {
    values = {
      fecha: params.fecha ?? values.fecha,
      importe: params.importe ?? values.importe,
      asunto: params.asunto ?? values.asunto,
      paga: params.paga ?? values.paga,
      cobra: params.cobra ?? values.cobra,
    };
  }
  const parsed = params.revisar ? parseInformalReceipt(values) : null;
  const errors = parsed && !parsed.ok ? parsed.errors : {};

  return (
    <main className="flex flex-col gap-4">
      <div>
        <h1 className="font-display text-3xl font-semibold">Recibos</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Justificante informal en A7 para entregar al cobrar. No se guarda: se imprime o se guarda como PDF desde el navegador.
        </p>
      </div>
      <form action="/recibos/informal" method="get" className="grid max-w-xl gap-4 rounded-xl border bg-card p-4 text-card-foreground sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="fecha" label="Fecha" error={errors.fecha}>
            <Input id="fecha" name="fecha" type="date" defaultValue={values.fecha} required />
          </Field>
          <Field id="importe" label="Importe (€)" error={errors.importe}>
            <Input id="importe" name="importe" inputMode="decimal" defaultValue={values.importe} required />
          </Field>
        </div>
        <Field id="asunto" label="Asunto" error={errors.asunto}>
          <Input id="asunto" name="asunto" defaultValue={values.asunto} required />
        </Field>
        <Field id="paga" label="Quién paga" hint="Si son varios, sepáralos con comas." error={errors.paga}>
          <Textarea id="paga" name="paga" rows={2} defaultValue={values.paga} required />
        </Field>
        <Field id="cobra" label="Quién cobra" error={errors.cobra}>
          <Input id="cobra" name="cobra" defaultValue={values.cobra} required />
        </Field>
        <div>
          <Button type="submit">Generar recibo</Button>
        </div>
      </form>
    </main>
  );
}
