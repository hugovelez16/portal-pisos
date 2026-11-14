import { centsToInput } from "@/domain/transaction";
import { findCollection } from "@/features/rent-collections/queries";
import { findTransactionDetail } from "@/features/transactions/queries";
import { requireUser } from "@/server/auth/authorization";
import { proposeSubject } from "./informal";

export type ReceiptPrefill = { fecha: string; importe: string; asunto: string; paga: string; cobra: string };

/**
 * R-RCB-05, R-RCB-03, R-RCB-04: datos del formulario a partir de un cobro del usuario de la sesion
 * (ambas consultas filtran por `owner_id`). Un cobro ajeno, inexistente o que no es un cobro es `null`.
 */
export async function findReceiptPrefill(transactionId: string): Promise<ReceiptPrefill | null> {
  const actor = await requireUser();
  const collection = await findCollection(transactionId);
  const detail = collection ? await findTransactionDetail(transactionId) : null;
  if (!collection || !detail) return null;
  const { transaction: t, lines } = collection;
  return {
    fecha: t.date,
    importe: centsToInput(t.amountCents),
    asunto: proposeSubject(t.date, lines),
    // R-ALQ-17: todos los inquilinos del contrato son pagadores.
    paga: detail.tenantName ?? "",
    cobra: actor.name,
  };
}
