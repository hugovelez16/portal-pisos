import { asc, eq, getTableColumns } from "drizzle-orm";
import { notFound } from "next/navigation";
import { strToU8, zipSync } from "fflate";
import { accountExportFileName, buildAccountExport, type AccountExportData } from "@/domain/account-export";
import { canExportAccount, type Actor } from "@/domain/policies";
import { requireUser } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import {
  category,
  contact,
  contactRole,
  lease,
  property,
  propertyContact,
  recurringTemplate,
  leaseTenant,
  rentCollectionLine,
  serviceContract,
  tenant,
  transaction,
  user,
} from "@/server/db/schema";

/**
 * R-USR-29, R-USR-30: lee todos los datos de la cuenta. Cada consulta filtra por `owner_id` = la
 * cuenta (R-USR-13); las categorias y roles base no son del usuario y no salen. R-USR-31: solo el
 * dueño exporta su cuenta, tambien si es admin.
 */
async function loadAccountExport(actor: Actor, accountId: string): Promise<AccountExportData> {
  if (!canExportAccount(actor, accountId)) notFound();
  const db = getDb();
  const [account] = await db
    .select({ name: user.name, email: user.email, createdAt: user.createdAt })
    .from(user)
    .where(eq(user.id, accountId))
    .limit(1);
  if (!account) notFound();

  const [
    properties,
    serviceContracts,
    tenants,
    leases,
    leaseTenants,
    transactions,
    rentCollectionLines,
    categories,
    contacts,
    contactRoles,
    propertyContacts,
    recurringTemplates,
  ] =
    await Promise.all([
      db.select().from(property).where(eq(property.ownerId, accountId)).orderBy(asc(property.createdAt), asc(property.id)),
      db
        .select()
        .from(serviceContract)
        .where(eq(serviceContract.ownerId, accountId))
        .orderBy(asc(serviceContract.createdAt), asc(serviceContract.id)),
      db.select().from(tenant).where(eq(tenant.ownerId, accountId)).orderBy(asc(tenant.createdAt), asc(tenant.id)),
      db.select().from(lease).where(eq(lease.ownerId, accountId)).orderBy(asc(lease.createdAt), asc(lease.id)),
      db
        .select({ leaseId: leaseTenant.leaseId, tenantId: leaseTenant.tenantId })
        .from(leaseTenant)
        .where(eq(leaseTenant.ownerId, accountId))
        .orderBy(asc(leaseTenant.createdAt), asc(leaseTenant.tenantId)),
      db
        .select({ ...getTableColumns(transaction), categoryName: category.name })
        .from(transaction)
        .innerJoin(category, eq(category.id, transaction.categoryId))
        .where(eq(transaction.ownerId, accountId))
        .orderBy(asc(transaction.date), asc(transaction.createdAt), asc(transaction.id)),
      db
        .select(getTableColumns(rentCollectionLine))
        .from(rentCollectionLine)
        .innerJoin(transaction, eq(transaction.id, rentCollectionLine.transactionId))
        .where(eq(transaction.ownerId, accountId))
        .orderBy(asc(rentCollectionLine.transactionId), asc(rentCollectionLine.position), asc(rentCollectionLine.id)),
      db.select().from(category).where(eq(category.ownerId, accountId)).orderBy(asc(category.createdAt), asc(category.id)),
      db
        .select({ ...getTableColumns(contact), roleName: contactRole.name })
        .from(contact)
        .leftJoin(contactRole, eq(contactRole.id, contact.roleId))
        .where(eq(contact.ownerId, accountId))
        .orderBy(asc(contact.createdAt), asc(contact.id)),
      db.select().from(contactRole).where(eq(contactRole.ownerId, accountId)).orderBy(asc(contactRole.createdAt), asc(contactRole.id)),
      db
        .select()
        .from(propertyContact)
        .where(eq(propertyContact.ownerId, accountId))
        .orderBy(asc(propertyContact.createdAt), asc(propertyContact.contactId)),
      // R-REC-32, R-REC-02
      db
        .select()
        .from(recurringTemplate)
        .where(eq(recurringTemplate.ownerId, accountId))
        .orderBy(asc(recurringTemplate.createdAt), asc(recurringTemplate.id)),
    ]);

  return {
    account,
    properties,
    serviceContracts,
    tenants,
    leases: leases.map((row) => ({
      ...row,
      tenantIds: leaseTenants.filter((link) => link.leaseId === row.id).map((link) => link.tenantId),
    })),
    transactions,
    rentCollectionLines,
    categories,
    contacts,
    contactRoles,
    propertyContacts,
    recurringTemplates,
  };
}

/**
 * R-USR-29, R-USR-45: ZIP con un CSV por entidad de la cuenta de la sesion. No recibe ningun
 * identificador: la cuenta sale siempre de la sesion (R-USR-30, R-USR-31).
 */
export async function exportOwnAccount(today: string): Promise<{ fileName: string; zip: Uint8Array<ArrayBuffer> }> {
  const actor = await requireUser();
  const files = buildAccountExport(await loadAccountExport(actor, actor.id));
  const zip = zipSync(Object.fromEntries(files.map((file) => [file.name, strToU8(file.content)])));
  return { fileName: accountExportFileName(today), zip: new Uint8Array(zip) };
}
