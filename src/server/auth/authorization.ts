import { notFound, redirect } from "next/navigation";
import { canAccessAdminPanel, canAccessOwned, canManageFeedback } from "@/domain/policies";
import { getSessionUser, type SessionUser } from "./session";

/**
 * Modulo unico de autorizacion (ADR-0002, seccion "Autorizacion"). Las paginas,
 * actions y queries no comparan roles ni `owner_id` por su cuenta: llaman aqui.
 */

/** Exige sesion; sin ella redirige a `/login`. Rol `user` o `admin`. */
export async function requireUser(): Promise<SessionUser> {
  const current = await getSessionUser();
  if (!current) redirect("/login");
  return current;
}

/** R-USR-16: solo `admin`; el resto recibe un error de acceso denegado (404). */
export async function requireAdmin(): Promise<SessionUser> {
  const current = await requireUser();
  if (!canAccessAdminPanel(current)) notFound();
  return current;
}

/**
 * R-USR-14: el dato de otro usuario falla igual que uno que no existe.
 * Devuelve el actor; el `owner_id` de las queries sale de `actor.id`, nunca del cliente.
 */
export async function requireOwner(ownerId: string): Promise<SessionUser> {
  const current = await requireUser();
  if (!canAccessOwned(current, ownerId)) notFound();
  return current;
}

/** R-COM-08: solo `admin` lista y revisa comentarios; el resto recibe 404. */
export async function requireFeedbackAdmin(): Promise<SessionUser> {
  const current = await requireUser();
  if (!canManageFeedback(current)) notFound();
  return current;
}
