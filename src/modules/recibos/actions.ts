"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { findCollection } from "@/features/rent-collections/queries";
import { requireModule, requireUser } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { receiptIssuer } from "@/server/db/schema";
import { isIssuerComplete, parseFormalReceipt, parseIssuer, type FormalField } from "./formal";
import { issueReceipt, voidReceipt } from "./issue";
import { getIssuer } from "./receipts";

export type IssuerState = { ok?: boolean } | null;
export type IssueState = {
  fieldErrors?: Partial<Record<FormalField, string>>;
  /** R-RCB-12: faltan datos para recibos; el formulario enlaza a Ajustes. */
  issuerMissing?: boolean;
  values?: Partial<Record<FormalField | "cobro", string>>;
} | null;

/** R-RCB-01, R-RCB-03: guarda los datos para recibos del usuario de la sesion (el `owner_id` nunca llega del cliente). */
export async function saveIssuerAction(_prev: IssuerState, formData: FormData): Promise<IssuerState> {
  const actor = await requireUser();
  await requireModule(actor, "recibos");
  const issuer = parseIssuer({
    nombre: String(formData.get("nombre") ?? ""),
    nif: String(formData.get("nif") ?? ""),
    domicilio: String(formData.get("domicilio") ?? ""),
  });
  await getDb()
    .insert(receiptIssuer)
    .values({ ownerId: actor.id, ...issuer })
    .onConflictDoUpdate({ target: receiptIssuer.ownerId, set: { ...issuer, updatedAt: new Date() } });
  revalidatePath("/ajustes");
  return { ok: true };
}

const FIELDS: FormalField[] = ["fecha", "periodo", "importe", "concepto", "paga", "nifs", "inmueble"];

/**
 * R-RCB-12 a R-RCB-16: emite un recibo formal. R-RCB-01: exige el modulo. R-RCB-02: `owner_id` es el de la
 * sesion. R-RCB-04: el cobro de origen debe ser del usuario. Sin datos para recibos no se emite.
 */
export async function issueReceiptAction(_prev: IssueState, formData: FormData): Promise<IssueState> {
  const actor = await requireUser();
  await requireModule(actor, "recibos");
  const values: Partial<Record<FormalField | "cobro", string>> = {};
  for (const field of FIELDS) values[field] = String(formData.get(field) ?? "");
  const cobro = String(formData.get("cobro") ?? "");
  if (cobro) values.cobro = cobro;

  let transactionId: string | null = null;
  if (cobro) {
    if (!z.uuid().safeParse(cobro).success || !(await findCollection(cobro))) notFound(); // R-RCB-04
    transactionId = cobro;
  }
  const issuer = await getIssuer();
  if (!isIssuerComplete(issuer)) return { issuerMissing: true, values }; // R-RCB-12
  const parsed = parseFormalReceipt(values);
  if (!parsed.ok) return { fieldErrors: parsed.errors, values };

  const created = await issueReceipt(getDb(), actor.id, { ...parsed.value, transactionId }, issuer);
  revalidatePath("/recibos");
  redirect(`/recibos/${created.id}`);
}

/** R-RCB-18, R-RCB-19, R-RCB-03: anula un recibo del usuario; uno ajeno se trata como inexistente. */
export async function voidReceiptAction(id: string): Promise<void> {
  const actor = await requireUser();
  await requireModule(actor, "recibos");
  if (!z.uuid().safeParse(id).success || !(await voidReceipt(getDb(), actor.id, id, new Date()))) notFound();
  revalidatePath("/recibos");
  revalidatePath(`/recibos/${id}`);
}
