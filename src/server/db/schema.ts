import { sql } from "drizzle-orm";
import { bigint, boolean, check, date, index, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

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
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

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
    deedUrl: text("deed_url"),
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
    receiptUrl: text("receipt_url"),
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
  ],
);
