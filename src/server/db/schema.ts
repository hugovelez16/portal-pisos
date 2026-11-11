import { boolean, index, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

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
