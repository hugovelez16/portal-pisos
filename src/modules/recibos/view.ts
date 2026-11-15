import { listReceiptAddresses, listReceipts, type ReceiptRow } from "./receipts";

/** R-RCB-24: filas y opciones de filtro de `/recibos`, ambas ya filtradas por `owner_id`. */
export async function findReceiptsView(address?: string): Promise<{ rows: ReceiptRow[]; addresses: string[] }> {
  const [rows, addresses] = await Promise.all([listReceipts(address || undefined), listReceiptAddresses()]);
  return { rows, addresses };
}
