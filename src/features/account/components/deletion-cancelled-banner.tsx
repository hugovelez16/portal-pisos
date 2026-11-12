import { cookies } from "next/headers";
import { DELETION_CANCELLED_COOKIE } from "@/server/auth/deletion-notice";
import { DeletionCancelledNotice } from "./deletion-cancelled-notice";

/** R-USR-41: muestra el aviso si el ultimo inicio de sesion cancelo el borrado programado. */
export async function DeletionCancelledBanner() {
  const jar = await cookies();
  if (!jar.has(DELETION_CANCELLED_COOKIE)) return null;
  return <DeletionCancelledNotice cookieName={DELETION_CANCELLED_COOKIE} />;
}
