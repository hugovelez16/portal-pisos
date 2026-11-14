import { and, eq, max, sql } from "drizzle-orm";
import type { Database } from "@/server/db/client";
import { receipt } from "@/server/db/schema";
import { nextReceiptNumber, type FormalReceiptInput, type Issuer } from "./formal";

export type NewReceipt = FormalReceiptInput & { transactionId: string | null };

/**
 * R-RCB-14, R-RCB-15: asigna el numero en la misma transaccion que el alta. El bloqueo consultivo por
 * usuario hace que dos emisiones simultaneas se esperen y lean el maximo ya confirmado; asi los
 * numeros son correlativos, sin huecos ni duplicados. El indice unico (`owner_id`, `number`) es la red.
 * R-RCB-02: `ownerId` sale de la sesion. R-RCB-16: el emisor y el resto de datos se copian aqui.
 */
export async function issueReceipt(db: Database, ownerId: string, data: NewReceipt, issuer: Issuer): Promise<{ id: string; number: number }> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`receipt:${ownerId}`}))`);
    const [row] = await tx.select({ max: max(receipt.number) }).from(receipt).where(eq(receipt.ownerId, ownerId));
    const number = nextReceiptNumber(row?.max ?? null);
    const [created] = await tx
      .insert(receipt)
      .values({
        ownerId,
        number,
        issueDate: data.issueDate,
        period: data.period,
        amountCents: data.amountCents,
        concept: data.concept,
        payerNames: data.payerNames,
        payerIds: data.payerIds,
        issuerName: issuer.issuerName,
        issuerId: issuer.issuerId,
        issuerAddress: issuer.issuerAddress,
        propertyAddress: data.propertyAddress,
        transactionId: data.transactionId,
      })
      .returning({ id: receipt.id, number: receipt.number });
    if (!created) throw new Error("[ERROR] No se pudo emitir el recibo");
    return created;
  });
}

/**
 * R-RCB-18, R-RCB-19, R-RCB-03: anula un recibo del usuario. `coalesce` conserva el primer `voidedAt`,
 * asi repetir la anulacion no cambia nada ni falla. `false` si no existe o es de otro usuario.
 */
export async function voidReceipt(db: Database, ownerId: string, id: string, now: Date): Promise<boolean> {
  const rows = await db
    .update(receipt)
    .set({ voidedAt: sql`coalesce(${receipt.voidedAt}, ${now.toISOString()}::timestamp)` })
    .where(and(eq(receipt.id, id), eq(receipt.ownerId, ownerId)))
    .returning({ id: receipt.id });
  return rows.length > 0;
}
