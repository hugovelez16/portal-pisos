import { notFound, redirect } from "next/navigation";
import { canUseModule } from "@/domain/module";
import { canAccessAdminPanel, canAccessOwned, canManageFeedback, canManageModules } from "@/domain/policies";
import { getModuleDefinition } from "@/modules/registry";
import { findModuleAccess } from "./modules";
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

/** R-MOD-23: solo `admin` edita el catalogo de modulos y gestiona las invitaciones; el resto recibe 404. */
export async function requireModuleAdmin(): Promise<SessionUser> {
  const current = await requireUser();
  if (!canManageModules(current)) notFound();
  return current;
}

/**
 * R-MOD-17, R-MOD-18: va en cada ruta y accion de un modulo. 404 si el modulo no existe o no tiene
 * codigo en el registro (R-MOD-07), esta apagado, el usuario no lo ve segun su estado o no lo tiene activado.
 */
export async function requireModule(session: SessionUser, code: string): Promise<void> {
  if (!getModuleDefinition(code)) notFound();
  const access = await findModuleAccess(session.id, code);
  if (!access || !canUseModule(session, access)) notFound();
}
