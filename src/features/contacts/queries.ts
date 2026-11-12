import { and, asc, count, eq, isNull, notInArray, or } from "drizzle-orm";
import { notFound } from "next/navigation";
import { canAssignRole } from "@/domain/contact-role";
import { requireUser } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { contact, contactRole, property, propertyContact } from "@/server/db/schema";
import { idSchema } from "./schema";

export type Contact = typeof contact.$inferSelect;
export type ContactRole = typeof contactRole.$inferSelect;
export type ContactRow = Contact & { roleName: string | null; propertyCount: number };

/** Valor del filtro de la lista para los contactos sin rol. */
export const NO_ROLE_FILTER = "sin-rol";

/** R-CON-04: toda lectura filtra por el `owner_id` de la sesion; nunca llega del cliente. */
export async function listContacts(roleFilter?: string): Promise<ContactRow[]> {
  const actor = await requireUser();
  const filter =
    roleFilter === NO_ROLE_FILTER
      ? isNull(contact.roleId)
      : roleFilter && idSchema.safeParse(roleFilter).success
        ? eq(contact.roleId, roleFilter)
        : undefined;
  const rows = await getDb()
    .select({ contact, roleName: contactRole.name, propertyCount: count(propertyContact.propertyId) })
    .from(contact)
    .leftJoin(contactRole, eq(contactRole.id, contact.roleId))
    .leftJoin(propertyContact, and(eq(propertyContact.contactId, contact.id), eq(propertyContact.ownerId, actor.id)))
    .where(and(eq(contact.ownerId, actor.id), filter))
    .groupBy(contact.id, contactRole.name)
    .orderBy(asc(contact.name));
  return rows.map((row) => ({ ...row.contact, roleName: row.roleName, propertyCount: row.propertyCount }));
}

/** R-CON-04, R-CON-05: el contacto de otro usuario o inexistente es `null`. */
export async function findContact(id: string): Promise<Contact | null> {
  const actor = await requireUser();
  if (!idSchema.safeParse(id).success) return null;
  const [row] = await getDb()
    .select()
    .from(contact)
    .where(and(eq(contact.id, id), eq(contact.ownerId, actor.id)))
    .limit(1);
  return row ?? null;
}

/** R-CON-05: igual que un `id` que no existe, responde 404. */
export async function getContact(id: string): Promise<Contact> {
  const found = await findContact(id);
  if (!found) notFound();
  return found;
}

/** R-CON-25, R-CON-04: los roles base y los propios del usuario de la sesion, nunca los de otro. */
export async function listRoles(options: { includeArchived?: boolean } = {}): Promise<ContactRole[]> {
  const actor = await requireUser();
  const visible = or(isNull(contactRole.ownerId), eq(contactRole.ownerId, actor.id));
  return getDb()
    .select()
    .from(contactRole)
    .where(options.includeArchived ? visible : and(visible, isNull(contactRole.archivedAt)))
    .orderBy(asc(contactRole.name));
}

/** R-CON-24, R-CON-27: roles que se ofrecen al asignar; `keepId` conserva el rol archivado que ya tiene el contacto. */
export async function listRoleOptions(keepId?: string | null): Promise<{ base: ContactRole[]; own: ContactRole[] }> {
  const actor = await requireUser();
  const all = await listRoles({ includeArchived: true });
  const offered = all.filter((role) => canAssignRole(role, actor.id, { alreadyAssigned: role.id === keepId }));
  return { base: offered.filter((role) => role.ownerId === null), own: offered.filter((role) => role.ownerId !== null) };
}

/** R-CON-04, R-CON-27: un rol visible para el usuario de la sesion, o `null`. */
export async function findRole(id: string): Promise<ContactRole | null> {
  if (!idSchema.safeParse(id).success) return null;
  const roles = await listRoles({ includeArchived: true });
  return roles.find((role) => role.id === id) ?? null;
}

/** R-CON-27: roles propios con su numero de contactos. */
export async function listOwnRolesWithUsage(): Promise<(ContactRole & { contacts: number })[]> {
  const actor = await requireUser();
  const rows = await getDb()
    .select({ role: contactRole, contacts: count(contact.id) })
    .from(contactRole)
    .leftJoin(contact, and(eq(contact.roleId, contactRole.id), eq(contact.ownerId, actor.id)))
    .where(eq(contactRole.ownerId, actor.id))
    .groupBy(contactRole.id)
    .orderBy(asc(contactRole.name));
  return rows.map((row) => ({ ...row.role, contacts: row.contacts }));
}

/** R-CON-14: inmuebles vinculados a un contacto (solo los del usuario de la sesion). */
export async function listContactProperties(contactId: string): Promise<{ id: string; alias: string; archived: boolean }[]> {
  const actor = await requireUser();
  const rows = await getDb()
    .select({ id: property.id, alias: property.alias, archivedAt: property.archivedAt })
    .from(propertyContact)
    .innerJoin(property, eq(property.id, propertyContact.propertyId))
    .where(and(eq(propertyContact.contactId, contactId), eq(propertyContact.ownerId, actor.id), eq(property.ownerId, actor.id)))
    .orderBy(asc(property.alias));
  return rows.map((row) => ({ id: row.id, alias: row.alias, archived: row.archivedAt !== null }));
}

export type PropertyContactRow = Contact & { roleName: string | null };

/** R-CON-14: contactos vinculados a un inmueble del usuario de la sesion. */
export async function listPropertyContacts(propertyId: string): Promise<PropertyContactRow[]> {
  const actor = await requireUser();
  const rows = await getDb()
    .select({ contact, roleName: contactRole.name })
    .from(propertyContact)
    .innerJoin(contact, eq(contact.id, propertyContact.contactId))
    .leftJoin(contactRole, eq(contactRole.id, contact.roleId))
    .where(and(eq(propertyContact.propertyId, propertyId), eq(propertyContact.ownerId, actor.id), eq(contact.ownerId, actor.id)))
    .orderBy(asc(contact.name));
  return rows.map((row) => ({ ...row.contact, roleName: row.roleName }));
}

/** R-CON-12, R-CON-13: contactos del usuario que aun no estan vinculados al inmueble. */
export async function listLinkableContacts(propertyId: string): Promise<{ id: string; label: string }[]> {
  const actor = await requireUser();
  const db = getDb();
  const linked = db
    .select({ id: propertyContact.contactId })
    .from(propertyContact)
    .where(and(eq(propertyContact.propertyId, propertyId), eq(propertyContact.ownerId, actor.id)));
  const rows = await db
    .select({ id: contact.id, name: contact.name, roleName: contactRole.name })
    .from(contact)
    .leftJoin(contactRole, eq(contactRole.id, contact.roleId))
    .where(and(eq(contact.ownerId, actor.id), notInArray(contact.id, linked)))
    .orderBy(asc(contact.name));
  return rows.map((row) => ({ id: row.id, label: row.roleName ? `${row.name} (${row.roleName})` : row.name }));
}
