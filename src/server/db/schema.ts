import { sql } from "drizzle-orm";
import type { DocLink } from "@/domain/links";
import { type AnyPgColumn, bigint, boolean, check, date, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

// Tablas requeridas por Better Auth.
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  // Campos del plugin admin de Better Auth. El rol lo fija ADMIN_EMAILS (R-USR-35).
  role: text("role").notNull().default("user"),
  banned: boolean("banned").notNull().default(false),
  banReason: text("ban_reason"),
  banExpires: timestamp("ban_expires"),
  // R-USR-46: antelacion de los avisos de vencimiento, de 7 a 180 dias.
  expiryNoticeDays: integer("expiry_notice_days").notNull().default(60),
  // R-USR-41: con valor, eliminacion pendiente; la purga borra la cuenta al llegar (R-USR-42).
  deletionScheduledAt: timestamp("deletion_scheduled_at"),
  // R-USR-65, R-USR-66: vacio = aun no ha visto el tutorial; con valor, ya lo vio o lo salto.
  tourSeenAt: timestamp("tour_seen_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => [check("user_expiry_notice_days_check", sql`${table.expiryNoticeDays} between 7 and 180`)]);

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  impersonatedBy: text("impersonated_by"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/** Inmueble (R-INM-*, docs/dominio/inmueble.md). Borrar la cuenta borra sus inmuebles (R-INM-27). */
export const property = pgTable(
  "property",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // R-INM-01, R-INM-03: un solo dueño, que no cambia.
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    alias: text("alias").notNull(),
    streetType: text("street_type").notNull(),
    streetName: text("street_name").notNull(),
    streetNumber: text("street_number").notNull(),
    block: text("block"),
    staircase: text("staircase"),
    floor: text("floor"),
    door: text("door"),
    postalCode: text("postal_code").notNull(),
    municipality: text("municipality").notNull(),
    province: text("province").notNull(),
    addressExtra: text("address_extra"),
    landRegistry: text("land_registry"),
    // R-ENL-01: 0 a N enlaces con nombre (ADR-0005).
    links: jsonb("links").$type<DocLink[]>().notNull().default(sql`'[]'::jsonb`),
    cadastralReference: text("cadastral_reference"),
    notes: text("notes"),
    // R-INM-11: archivado si y solo si tiene valor.
    archivedAt: timestamp("archived_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("property_owner_id_idx").on(table.ownerId),
    // R-INM-20: catastro unico por usuario (archivados incluidos); los NULL no chocan entre si.
    uniqueIndex("property_owner_cadastral_reference_uidx").on(table.ownerId, table.cadastralReference),
  ],
);

/**
 * Categoria (R-MOV-22 a R-MOV-25, R-MOV-36 a R-MOV-41, docs/dominio/categoria.md).
 * Base: `owner_id` nulo y `code` con valor (se siembra en la migracion). Propia: al reves.
 */
export const category = pgTable(
  "category",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: text("owner_id").references(() => user.id, { onDelete: "cascade" }),
    code: text("code"),
    name: text("name").notNull(),
    // R-MOV-36: income o expense; no cambia despues.
    kind: text("kind").notNull(),
    // R-MOV-41: solo las propias con movimientos se archivan.
    archivedAt: timestamp("archived_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("category_owner_id_idx").on(table.ownerId),
    uniqueIndex("category_code_uidx").on(table.code),
    // R-MOV-39: nombre unico entre las propias del usuario, sin distinguir mayusculas.
    uniqueIndex("category_owner_name_uidx").on(table.ownerId, sql`lower(${table.name})`),
    check("category_kind_check", sql`${table.kind} in ('income', 'expense')`),
    check("category_base_or_own_check", sql`(${table.ownerId} is null) = (${table.code} is not null)`),
  ],
);

/** Movimiento (R-MOV-01 a R-MOV-14, docs/dominio/movimiento.md). Borrar la cuenta o el inmueble los borra. */
export const transaction = pgTable(
  "transaction",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // R-MOV-01: dueño = usuario de la sesion; no cambia.
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => property.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    // R-MOV-05: dia del apunte (AAAA-MM-DD), admite fechas futuras.
    date: date("date", { mode: "string" }).notNull(),
    // R-MOV-07, R-MOV-08: centimos enteros, mayor que 0.
    amountCents: bigint("amount_cents", { mode: "number" }).notNull(),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => category.id, { onDelete: "no action" }),
    // R-MOV-15: un cobro de alquiler es un ingreso con `lease_id`. R-ALQ-35: el contrato con cobros no se borra.
    leaseId: uuid("lease_id").references((): AnyPgColumn => lease.id, { onDelete: "no action" }),
    // R-MOV-09: como mucho un contrato enlazado. R-SRV-32: el contrato con movimientos no se borra.
    serviceContractId: uuid("service_contract_id").references((): AnyPgColumn => serviceContract.id, {
      onDelete: "no action",
    }),
    // R-ENL-01: 0 a N enlaces con nombre (ADR-0005).
    links: jsonb("links").$type<DocLink[]>().notNull().default(sql`'[]'::jsonb`),
    notes: text("notes"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("transaction_owner_date_idx").on(table.ownerId, table.date),
    index("transaction_property_id_idx").on(table.propertyId),
    index("transaction_category_id_idx").on(table.categoryId),
    check("transaction_kind_check", sql`${table.kind} in ('income', 'expense')`),
    check("transaction_amount_check", sql`${table.amountCents} > 0`),
    index("transaction_lease_id_idx").on(table.leaseId),
    // R-MOV-15: solo un ingreso puede ser un cobro.
    check("transaction_lease_income_check", sql`${table.leaseId} is null or ${table.kind} = 'income'`),
    index("transaction_service_contract_id_idx").on(table.serviceContractId),
    // R-MOV-09: serviceContractId y leaseId nunca a la vez.
    check("transaction_one_contract_check", sql`${table.serviceContractId} is null or ${table.leaseId} is null`),
  ],
);

/** Inquilino (R-ALQ-01 a R-ALQ-10, R-ALQ-24 a R-ALQ-29, docs/dominio/alquiler.md). Borrar la cuenta los borra (R-ALQ-23). */
export const tenant = pgTable(
  "tenant",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // R-ALQ-01, R-ALQ-02: un solo dueño, el de la sesion; no cambia.
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    idType: text("id_type"),
    idNumber: text("id_number"),
    phone: text("phone"),
    email: text("email"),
    // R-ENL-01: 0 a N enlaces con nombre (ADR-0005).
    links: jsonb("links").$type<DocLink[]>().notNull().default(sql`'[]'::jsonb`),
    notes: text("notes"),
    // R-ALQ-28: archivado si y solo si tiene valor.
    archivedAt: timestamp("archived_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("tenant_owner_id_idx").on(table.ownerId),
    check("tenant_id_type_check", sql`${table.idType} in ('dni', 'nie', 'passport', 'other')`),
    // R-ALQ-24: tipo y numero van los dos o ninguno.
    check("tenant_id_pair_check", sql`(${table.idType} is null) = (${table.idNumber} is null)`),
  ],
);

/** Contrato de alquiler (R-ALQ-11 a R-ALQ-17, R-ALQ-19, R-ALQ-31 a R-ALQ-34). Borrar la cuenta o el inmueble los borra. */
export const lease = pgTable(
  "lease",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => property.id, { onDelete: "cascade" }),
    startDate: date("start_date", { mode: "string" }).notNull(),
    endDate: date("end_date", { mode: "string" }).notNull(),
    terminationDate: date("termination_date", { mode: "string" }),
    // R-ALQ-12, R-ALQ-33: centimos mensuales, mayor que 0.
    baseRentCents: bigint("base_rent_cents", { mode: "number" }).notNull(),
    depositCents: bigint("deposit_cents", { mode: "number" }),
    // R-ALQ-19: tipos de servicio repercutidos, sin repetidos.
    passThroughServiceTypes: text("pass_through_service_types").array().notNull().default(sql`'{}'::text[]`),
    // R-ENL-01: 0 a N enlaces con nombre (ADR-0005).
    links: jsonb("links").$type<DocLink[]>().notNull().default(sql`'[]'::jsonb`),
    notes: text("notes"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("lease_owner_id_idx").on(table.ownerId),
    index("lease_property_id_idx").on(table.propertyId),
    check("lease_end_after_start_check", sql`${table.endDate} > ${table.startDate}`),
    check(
      "lease_termination_range_check",
      sql`${table.terminationDate} is null or (${table.terminationDate} >= ${table.startDate} and ${table.terminationDate} <= ${table.endDate})`,
    ),
    check("lease_base_rent_check", sql`${table.baseRentCents} > 0`),
    check("lease_deposit_check", sql`${table.depositCents} is null or ${table.depositCents} > 0`),
  ],
);

/**
 * Inquilinos cotitulares de un contrato (R-ALQ-17): 1..N, sin repetidos. `owner_id` es el del contrato
 * (R-ALQ-05). R-ALQ-28: el inquilino con contratos no se borra.
 */
export const leaseTenant = pgTable(
  "lease_tenant",
  {
    leaseId: uuid("lease_id")
      .notNull()
      .references(() => lease.id, { onDelete: "cascade" }),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenant.id, { onDelete: "no action" }),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.leaseId, table.tenantId] }),
    index("lease_tenant_tenant_id_idx").on(table.tenantId),
    index("lease_tenant_owner_id_idx").on(table.ownerId),
  ],
);

/** Contrato de servicio (R-SRV-01 a R-SRV-33, docs/dominio/contrato-servicio.md). Borrar la cuenta o el inmueble los borra. */
export const serviceContract = pgTable(
  "service_contract",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // R-SRV-01, R-SRV-02, R-SRV-03: un solo dueño, el de la sesion; no cambia.
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    // R-SRV-06, R-SRV-29: inmueble propio, fijo al crear.
    propertyId: uuid("property_id")
      .notNull()
      .references(() => property.id, { onDelete: "cascade" }),
    serviceType: text("service_type").notNull(),
    provider: text("provider").notNull(),
    contractNumber: text("contract_number"),
    holder: text("holder").notNull(),
    // R-SRV-25: el inquilino con contratos de servicio no se borra.
    tenantId: uuid("tenant_id").references(() => tenant.id, { onDelete: "no action" }),
    holderName: text("holder_name"),
    // R-SRV-24, R-CON-18: borrar el contacto deja el contrato sin `contact_id`.
    contactId: uuid("contact_id").references(() => contact.id, { onDelete: "set null" }),
    // R-SRV-11: centimos, mayor que 0.
    referenceAmountCents: bigint("reference_amount_cents", { mode: "number" }),
    periodicity: text("periodicity"),
    startDate: date("start_date", { mode: "string" }),
    endDate: date("end_date", { mode: "string" }),
    renewalDate: date("renewal_date", { mode: "string" }),
    // R-ENL-01: 0 a N enlaces con nombre (ADR-0005).
    links: jsonb("links").$type<DocLink[]>().notNull().default(sql`'[]'::jsonb`),
    notes: text("notes"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("service_contract_owner_id_idx").on(table.ownerId),
    index("service_contract_property_id_idx").on(table.propertyId),
    index("service_contract_tenant_id_idx").on(table.tenantId),
    index("service_contract_contact_id_idx").on(table.contactId),
    check(
      "service_contract_type_check",
      sql`${table.serviceType} in ('water', 'electricity', 'gas', 'tv', 'internet', 'insurance', 'community', 'propertyTax', 'other')`,
    ),
    check("service_contract_holder_check", sql`${table.holder} in ('owner', 'tenant', 'other')`),
    // R-SRV-25, R-SRV-26
    check("service_contract_tenant_check", sql`(${table.holder} = 'tenant') = (${table.tenantId} is not null)`),
    check("service_contract_holder_name_check", sql`(${table.holder} = 'other') = (${table.holderName} is not null)`),
    check("service_contract_amount_check", sql`${table.referenceAmountCents} is null or ${table.referenceAmountCents} > 0`),
    check(
      "service_contract_periodicity_check",
      sql`${table.periodicity} is null or ${table.periodicity} in ('monthly', 'bimonthly', 'quarterly', 'semiannual', 'annual')`,
    ),
    // R-SRV-15
    check(
      "service_contract_dates_check",
      sql`${table.startDate} is null or ${table.endDate} is null or ${table.endDate} >= ${table.startDate}`,
    ),
  ],
);

/**
 * Linea de cobro (R-MOV-15 a R-MOV-21, R-MOV-33, R-MOV-34). Borrar el cobro borra sus lineas; borrar el
 * gasto de origen deja `source_expense_id` sin valor.
 */
export const rentCollectionLine = pgTable(
  "rent_collection_line",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    transactionId: uuid("transaction_id")
      .notNull()
      .references(() => transaction.id, { onDelete: "cascade" }),
    lineType: text("line_type").notNull(),
    // R-MOV-07, R-MOV-08: centimos enteros, mayor que 0.
    amountCents: bigint("amount_cents", { mode: "number" }).notNull(),
    serviceType: text("service_type"),
    // R-MOV-34: borrar el gasto de origen deja la linea sin enlace.
    sourceExpenseId: uuid("source_expense_id").references(() => transaction.id, { onDelete: "set null" }),
    position: integer("position").notNull().default(0),
  },
  (table) => [
    index("rent_collection_line_transaction_id_idx").on(table.transactionId),
    index("rent_collection_line_source_expense_id_idx").on(table.sourceExpenseId),
    check("rent_collection_line_type_check", sql`${table.lineType} in ('baseRent', 'passThrough')`),
    check("rent_collection_line_amount_check", sql`${table.amountCents} > 0`),
    // R-MOV-17: la repercutida tiene tipo de servicio; la renta base ni tipo ni gasto de origen.
    check(
      "rent_collection_line_shape_check",
      sql`(${table.lineType} = 'passThrough' and ${table.serviceType} is not null) or (${table.lineType} = 'baseRent' and ${table.serviceType} is null and ${table.sourceExpenseId} is null)`,
    ),
  ],
);

/**
 * Plantilla recurrente (R-REC-01 a R-REC-32, docs/dominio/recurrente.md). Propone movimientos; nunca
 * los crea sola (R-REC-19). Borrar el inmueble, el contrato enlazado o la cuenta la borra (R-REC-30).
 */
export const recurringTemplate = pgTable(
  "recurring_template",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // R-REC-01: dueño = usuario de la sesion; no cambia.
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => property.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    // R-REC-31: la categoria usada por una plantilla se archiva, no se borra.
    categoryId: uuid("category_id")
      .notNull()
      .references(() => category.id, { onDelete: "no action" }),
    // R-REC-07, R-REC-12: centimos; vacio solo con `lease_id`.
    amountCents: bigint("amount_cents", { mode: "number" }),
    periodicity: text("periodicity").notNull(),
    dayOfMonth: integer("day_of_month").notNull(),
    startDate: date("start_date", { mode: "string" }).notNull(),
    endDate: date("end_date", { mode: "string" }),
    serviceContractId: uuid("service_contract_id").references(() => serviceContract.id, { onDelete: "cascade" }),
    leaseId: uuid("lease_id").references(() => lease.id, { onDelete: "cascade" }),
    notes: text("notes"),
    nextDate: date("next_date", { mode: "string" }).notNull(),
    paused: boolean("paused").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("recurring_template_owner_id_idx").on(table.ownerId),
    index("recurring_template_property_id_idx").on(table.propertyId),
    index("recurring_template_category_id_idx").on(table.categoryId),
    index("recurring_template_service_contract_id_idx").on(table.serviceContractId),
    index("recurring_template_lease_id_idx").on(table.leaseId),
    check("recurring_template_kind_check", sql`${table.kind} in ('income', 'expense')`),
    check(
      "recurring_template_periodicity_check",
      sql`${table.periodicity} in ('monthly', 'bimonthly', 'quarterly', 'semiannual', 'annual')`,
    ),
    // R-REC-09
    check("recurring_template_day_check", sql`${table.dayOfMonth} between 1 and 31`),
    // R-REC-10
    check("recurring_template_dates_check", sql`${table.endDate} is null or ${table.endDate} >= ${table.startDate}`),
    // R-REC-11: como mucho un contrato enlazado.
    check("recurring_template_one_contract_check", sql`${table.serviceContractId} is null or ${table.leaseId} is null`),
    // R-REC-07, R-REC-12: importe mayor que 0, y sin importe solo la plantilla de alquiler (ingreso mensual).
    check("recurring_template_amount_check", sql`${table.amountCents} is null or ${table.amountCents} > 0`),
    check(
      "recurring_template_lease_check",
      sql`(${table.leaseId} is null and ${table.amountCents} is not null) or (${table.leaseId} is not null and ${table.amountCents} is null and ${table.kind} = 'income' and ${table.periodicity} = 'monthly')`,
    ),
  ],
);

/**
 * Rol de contacto (R-CON-24 a R-CON-27, docs/dominio/contacto.md). Base: `owner_id` nulo y `code` con
 * valor (se siembra en la migracion). Propio: al reves. Borrar la cuenta borra los propios (R-CON-20).
 */
export const contactRole = pgTable(
  "contact_role",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: text("owner_id").references(() => user.id, { onDelete: "cascade" }),
    code: text("code"),
    name: text("name").notNull(),
    // R-CON-27: solo los propios con contactos se archivan.
    archivedAt: timestamp("archived_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("contact_role_owner_id_idx").on(table.ownerId),
    uniqueIndex("contact_role_code_uidx").on(table.code),
    // R-CON-26: nombre unico entre los propios del usuario, sin distinguir mayusculas.
    uniqueIndex("contact_role_owner_name_uidx").on(table.ownerId, sql`lower(${table.name})`),
    check("contact_role_base_or_own_check", sql`(${table.ownerId} is null) = (${table.code} is not null)`),
  ],
);

/** Contacto (R-CON-01 a R-CON-11, R-CON-21 a R-CON-23). Borrar la cuenta los borra (R-CON-20). */
export const contact = pgTable(
  "contact",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // R-CON-01, R-CON-02, R-CON-03: un solo dueño, el de la sesion; no cambia.
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    // R-CON-24, R-CON-27: un rol con contactos no se borra, se archiva.
    roleId: uuid("role_id").references(() => contactRole.id, { onDelete: "no action" }),
    phone: text("phone"),
    email: text("email"),
    notes: text("notes"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("contact_owner_id_idx").on(table.ownerId),
    index("contact_role_id_idx").on(table.roleId),
    // R-CON-21: al menos telefono o email.
    check("contact_phone_or_email_check", sql`${table.phone} is not null or ${table.email} is not null`),
  ],
);

/**
 * Vinculo contacto-inmueble (R-CON-12 a R-CON-19). R-CON-13: como mucho uno por par (clave primaria).
 * R-CON-18, R-CON-19: borrar el contacto o el inmueble borra el vinculo y nada mas.
 */
export const propertyContact = pgTable(
  "property_contact",
  {
    contactId: uuid("contact_id")
      .notNull()
      .references(() => contact.id, { onDelete: "cascade" }),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => property.id, { onDelete: "cascade" }),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.contactId, table.propertyId] }),
    index("property_contact_property_id_idx").on(table.propertyId),
    index("property_contact_owner_id_idx").on(table.ownerId),
  ],
);

/**
 * Comentario de un usuario: fallo, mejora o pregunta (R-COM-*, docs/dominio/comentario.md). Borrar la cuenta
 * borra sus comentarios (R-COM-10). `section` solo tiene valor si es un fallo (R-COM-02).
 */
export const feedback = pgTable(
  "feedback",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    section: text("section"),
    message: text("message").notNull(),
    appVersion: text("app_version").notNull(),
    path: text("path").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    // R-COM-09: con valor, el admin lo marco como revisado.
    reviewedAt: timestamp("reviewed_at"),
  },
  (table) => [
    // R-COM-06: cuenta los envios recientes de un usuario.
    index("feedback_owner_created_idx").on(table.ownerId, table.createdAt),
    index("feedback_created_idx").on(table.createdAt),
    check("feedback_kind_check", sql`${table.kind} in ('bug', 'improvement', 'question')`),
    check("feedback_section_check", sql`(${table.kind} = 'bug') = (${table.section} is not null)`),
  ],
);

/**
 * Catalogo de modulos (R-MOD-01 a R-MOD-07, docs/dominio/modulo.md). Global: sin `owner_id`.
 * Cada modulo nuevo inserta su fila con `status` = `hidden` en su migracion (R-MOD-04).
 */
export const appModule = pgTable(
  "module",
  {
    // R-MOD-02: unico, no cambia y coincide con `src/modules/<code>/` y el registro.
    code: text("code").primaryKey(),
    name: text("name").notNull(),
    description: text("description").notNull(),
    status: text("status").notNull().default("hidden"),
    // R-MOD-03: solo `free` por ahora (D11).
    pricing: text("pricing").notNull().default("free"),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [
    check("module_status_check", sql`${table.status} in ('available', 'beta', 'hidden', 'disabled')`),
    check("module_pricing_check", sql`${table.pricing} = 'free'`),
  ],
);

/**
 * Modulos de cada usuario (R-MOD-09 a R-MOD-16). Borrar la cuenta borra sus filas (R-MOD-25).
 * Desactivar pone `enabled` en false y conserva los datos (R-MOD-10).
 */
export const userModule = pgTable(
  "user_module",
  {
    // R-MOD-21: sale de la sesion; solo la invitacion del admin fija el de otra cuenta.
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    moduleCode: text("module_code")
      .notNull()
      .references(() => appModule.code, { onDelete: "cascade", onUpdate: "cascade" }),
    enabled: boolean("enabled").notNull().default(false),
    // R-MOD-14: solo lo cambia el admin.
    betaGranted: boolean("beta_granted").notNull().default(false),
    enabledAt: timestamp("enabled_at").notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.ownerId, table.moduleCode] })],
);

/**
 * Datos para recibos de un usuario: quien cobra (R-RCB-12, docs/dominio/recibo.md). Uno por usuario;
 * borrar la cuenta los borra (R-RCB-28).
 */
export const receiptIssuer = pgTable("receipt_issuer", {
  ownerId: text("owner_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  issuerName: text("issuer_name").notNull().default(""),
  issuerId: text("issuer_id").notNull().default(""),
  issuerAddress: text("issuer_address").notNull().default(""),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/**
 * Recibo formal (R-RCB-12 a R-RCB-23). No se edita ni se borra: solo se anula (R-RCB-17, R-RCB-18).
 * Los datos de pagadores, emisor e inmueble son copias al emitir (R-RCB-16). Borrar la cuenta los borra (R-RCB-28).
 */
export const receipt = pgTable(
  "receipt",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // R-RCB-02: dueño = usuario de la sesion; no cambia.
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    // R-RCB-14: correlativo por usuario.
    number: integer("number").notNull(),
    issueDate: date("issue_date", { mode: "string" }).notNull(),
    period: text("period").notNull(),
    // R-RCB-13: centimos enteros, mayor que 0.
    amountCents: bigint("amount_cents", { mode: "number" }).notNull(),
    concept: text("concept").notNull(),
    payerNames: text("payer_names").notNull(),
    payerIds: text("payer_ids"),
    issuerName: text("issuer_name").notNull(),
    issuerId: text("issuer_id").notNull(),
    issuerAddress: text("issuer_address").notNull(),
    propertyAddress: text("property_address").notNull(),
    // R-RCB-20: si se borra el cobro, el recibo se conserva y esto pasa a vacio.
    transactionId: uuid("transaction_id").references(() => transaction.id, { onDelete: "set null" }),
    // R-RCB-18: con valor, el recibo esta anulado.
    voidedAt: timestamp("voided_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("receipt_owner_number_uidx").on(table.ownerId, table.number),
    index("receipt_transaction_id_idx").on(table.transactionId),
    check("receipt_amount_check", sql`${table.amountCents} > 0`),
  ],
);
