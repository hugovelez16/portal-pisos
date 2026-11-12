import { headers } from "next/headers";
import { isRole, type Role } from "@/domain/roles";
import { getAuth } from "./index";

export type SessionUser = { id: string; name: string; email: string; role: Role };

export async function getSessionUser(): Promise<SessionUser | null> {
  // Leer las cabeceras primero marca la ruta como dinamica antes de tocar la configuracion.
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  if (!session) return null;
  const role = (session.user as { role?: unknown }).role;
  if (!isRole(role)) return null;
  return { id: session.user.id, name: session.user.name, email: session.user.email, role };
}
