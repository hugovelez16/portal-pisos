import { exportOwnAccount } from "@/features/account/export";
import { todayInSpain } from "@/features/transactions/options";

export const dynamic = "force-dynamic";

/**
 * R-USR-29, R-USR-45: descarga el ZIP con los datos de la cuenta de la sesion. Los parametros de la
 * peticion se ignoran: no hay forma de pedir otra cuenta (R-USR-30, R-USR-31).
 */
export async function GET(): Promise<Response> {
  const { fileName, zip } = await exportOwnAccount(todayInSpain());
  return new Response(zip, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
