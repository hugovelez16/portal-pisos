"use server";

import { and, count, eq, ne } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { canChangePropertyLinks } from "@/domain/contact";
import { canAssignRole, decideRoleRemoval, validateOwnRoleName } from "@/domain/contact-role";
import { canLinkContact } from "@/domain/policies";
import { findProperty } from "@/features/properties/queries";
import { requireUser } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { contact, contactRole, propertyContact } from "@/server/db/schema";
import { findContact, findRole } from "./queries";
import { formValues, idSchema, parseContactForm, roleSchema, type FieldErrors } from "./schema";

/** `values` devuelve lo escrito: React vacia el formulario tras cada action. */
export type ContactFormState = { fieldErrors?: FieldErrors; message?: string; values?: Record<string, string> } | null;
export type RoleState = { message?: string; fieldErrors?: { name?: string }; ok?: boolean } | null;
export type LinkState = { message?: string; ok?: boolean } | null;

function isUniqueViolation(error: unknown): boolean {
  let current: unknown = error;
  while (current && typeof current === "object") {
    if ((current as { code?: unknown }).code === "23505") return true;
    current = (current as { cause?: unknown }).cause;
  }
  return false;
}

/** R-CON-24, R-CON-27: el rol es base o propio y no esta archivado (salvo el que el contacto ya tiene). */
async function roleIsAssignable(actorId: string, roleId: string | null, currentRoleId: string | null): Promise<boolean> {
  if (roleId === null) return true;
  const role = await findRole(roleId);
  return role !== null && canAssignRole(role, actorId, { alreadyAssigned: roleId === currentRoleId });
}

/** R-CON-02: el dueño es el usuario de la sesion; el formulario no puede traer `owner_id`. */
export async function createContactAction(_prev: ContactFormState, formData: FormData): Promise<ContactFormState> {
  const actor = await requireUser();
  const parsed = parseContactForm(formData);
  if (!parsed.ok) return { fieldErrors: parsed.fieldErrors, values: formValues(formData) };
  if (!(await roleIsAssignable(actor.id, parsed.data.roleId, null))) {
    return { fieldErrors: { roleId: "El rol no existe" }, values: formValues(formData) };
  }
  await getDb().insert(contact).values({ ...parsed.data, ownerId: actor.id });
  redirect("/contactos");
}

/** R-CON-03: la actualizacion nunca toca `owner_id`. R-CON-05: el de otro usuario no existe. */
export async function updateContactAction(id: string, _prev: ContactFormState, formData: FormData): Promise<ContactFormState> {
  const actor = await requireUser();
  const current = await findContact(id);
  if (!current) return { message: "El contacto no existe" };
  const parsed = parseContactForm(formData);
  if (!parsed.ok) return { fieldErrors: parsed.fieldErrors, values: formValues(formData) };
  if (!(await roleIsAssignable(actor.id, parsed.data.roleId, current.roleId))) {
    return { fieldErrors: { roleId: "El rol no existe" }, values: formValues(formData) };
  }
  await getDb()
    .update(contact)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(and(eq(contact.id, id), eq(contact.ownerId, actor.id)));
  redirect("/contactos");
}

/** R-CON-18: se borra siempre; los vinculos caen por `on delete cascade` y los inmuebles no cambian. */
export async function deleteContactAction(id: string): Promise<ContactFormState> {
  const actor = await requireUser();
  const current = await findContact(id);
  if (!current) return { message: "El contacto no existe" };
  await getDb().delete(contact).where(and(eq(contact.id, id), eq(contact.ownerId, actor.id)));
  redirect("/contactos");
}

const NAME_MESSAGES = {
  empty: "Escribe un nombre",
  duplicate: "Ya tienes un rol con ese nombre",
  "base-name": "Ese nombre ya está en la lista base. Elígelo en el desplegable",
} as const;

/** Nombres de los demas roles propios del usuario (R-CON-26). */
async function otherOwnRoleNames(ownerId: string, exceptId?: string): Promise<string[]> {
  const rows = await getDb()
    .select({ name: contactRole.name })
    .from(contactRole)
    .where(and(eq(contactRole.ownerId, ownerId), exceptId ? ne(contactRole.id, exceptId) : undefined));
  return rows.map((row) => row.name);
}

/** R-CON-26: el dueño es la sesion; los roles base no se crean (R-CON-25). */
export async function createRoleAction(_prev: RoleState, formData: FormData): Promise<RoleState> {
  const actor = await requireUser();
  const parsed = roleSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) return { fieldErrors: { name: parsed.error.issues[0]?.message } };
  const check = validateOwnRoleName(parsed.data.name, await otherOwnRoleNames(actor.id));
  if (!check.ok) return { fieldErrors: { name: NAME_MESSAGES[check.reason] } };
  try {
    await getDb().insert(contactRole).values({ ownerId: actor.id, name: parsed.data.name });
  } catch (error) {
    if (isUniqueViolation(error)) return { fieldErrors: { name: NAME_MESSAGES.duplicate } };
    throw error;
  }
  revalidatePath("/contactos/roles");
  return { ok: true };
}

/** R-CON-26: renombrar con la misma validacion; los contactos no cambian. Los base no se tocan (R-CON-25). */
export async function renameRoleAction(id: string, _prev: RoleState, formData: FormData): Promise<RoleState> {
  const actor = await requireUser();
  if (!idSchema.safeParse(id).success) return { message: "El rol no existe" };
  const parsed = roleSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) return { fieldErrors: { name: parsed.error.issues[0]?.message } };
  const check = validateOwnRoleName(parsed.data.name, await otherOwnRoleNames(actor.id, id));
  if (!check.ok) return { fieldErrors: { name: NAME_MESSAGES[check.reason] } };
  try {
    const updated = await getDb()
      .update(contactRole)
      .set({ name: parsed.data.name })
      .where(and(eq(contactRole.id, id), eq(contactRole.ownerId, actor.id)))
      .returning({ id: contactRole.id });
    if (updated.length === 0) return { message: "El rol no existe" };
  } catch (error) {
    if (isUniqueViolation(error)) return { fieldErrors: { name: NAME_MESSAGES.duplicate } };
    throw error;
  }
  revalidatePath("/contactos/roles");
  return { ok: true };
}

/** R-CON-27: sin contactos se borra; con contactos se archiva y ellos lo conservan. */
export async function removeRoleAction(id: string): Promise<RoleState> {
  const actor = await requireUser();
  if (!idSchema.safeParse(id).success) return { message: "El rol no existe" };
  const db = getDb();
  const [own] = await db
    .select({ id: contactRole.id })
    .from(contactRole)
    .where(and(eq(contactRole.id, id), eq(contactRole.ownerId, actor.id)))
    .limit(1);
  if (!own) return { message: "El rol no existe" };

  const [usage] = await db
    .select({ total: count() })
    .from(contact)
    .where(and(eq(contact.roleId, id), eq(contact.ownerId, actor.id)));
  if (decideRoleRemoval(usage?.total ?? 0) === "delete") {
    await db.delete(contactRole).where(and(eq(contactRole.id, id), eq(contactRole.ownerId, actor.id)));
  } else {
    await db
      .update(contactRole)
      .set({ archivedAt: new Date() })
      .where(and(eq(contactRole.id, id), eq(contactRole.ownerId, actor.id)));
  }
  revalidatePath("/contactos/roles");
  return { ok: true };
}

const NOT_FOUND = "El contacto o el inmueble no existe";
const PROPERTY_ARCHIVED = "El inmueble está archivado: desarchívalo para cambiar sus contactos";

/**
 * R-CON-12: contacto e inmueble del mismo usuario; el de otro falla como "no existe".
 * R-CON-13: vincular de nuevo un par ya vinculado no crea otro. R-CON-17: no con el inmueble archivado.
 */
export async function linkContactAction(propertyId: string, _prev: LinkState, formData: FormData): Promise<LinkState> {
  const actor = await requireUser();
  const contactId = formData.get("contactId");
  if (typeof contactId !== "string" || contactId === "") return { message: "Elige un contacto" };
  if (!idSchema.safeParse(propertyId).success || !idSchema.safeParse(contactId).success) return { message: NOT_FOUND };
  const [prop, found] = await Promise.all([findProperty(propertyId), findContact(contactId)]);
  if (!prop || !found || !canLinkContact(actor, found.ownerId, prop.ownerId)) return { message: NOT_FOUND };
  if (!canChangePropertyLinks(prop).ok) return { message: PROPERTY_ARCHIVED };
  await getDb()
    .insert(propertyContact)
    .values({ contactId: found.id, propertyId: prop.id, ownerId: actor.id })
    .onConflictDoNothing();
  revalidatePath(`/inmuebles/${prop.id}`);
  return { ok: true };
}

/** R-CON-16: desvincular borra solo el vinculo. R-CON-17: no con el inmueble archivado. */
export async function unlinkContactAction(propertyId: string, contactId: string): Promise<LinkState> {
  const actor = await requireUser();
  if (!idSchema.safeParse(propertyId).success || !idSchema.safeParse(contactId).success) return { message: NOT_FOUND };
  const [prop, found] = await Promise.all([findProperty(propertyId), findContact(contactId)]);
  if (!prop || !found || !canLinkContact(actor, found.ownerId, prop.ownerId)) return { message: NOT_FOUND };
  if (!canChangePropertyLinks(prop).ok) return { message: PROPERTY_ARCHIVED };
  await getDb()
    .delete(propertyContact)
    .where(and(eq(propertyContact.contactId, found.id), eq(propertyContact.propertyId, prop.id), eq(propertyContact.ownerId, actor.id)));
  revalidatePath(`/inmuebles/${prop.id}`);
  return { ok: true };
}
