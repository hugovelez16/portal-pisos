import { and, count, desc, eq, gte, max, sql, type SQL } from "drizzle-orm";
import { activeSince } from "@/domain/admin";
import type { Role } from "@/domain/roles";
import { parseFeedbackKind, type FeedbackKind, type FeedbackSection } from "@/domain/feedback";
import { requireAdmin, requireFeedbackAdmin } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { feedback, property, session, transaction, user } from "@/server/db/schema";

/** R-USR-17: solo metadatos de cuenta. Ningun campo de contenido (R-USR-15). */
export type AccountRow = {
  id: string;
  email: string;
  name: string;
  role: Role;
  createdAt: Date;
  emailVerified: boolean;
  banned: boolean;
  banReason: string | null;
  lastAccessAt: Date | null;
  propertyCount: number;
  transactionCount: number;
};

/**
 * R-USR-17: lista de cuentas con contadores. Los inmuebles y movimientos se cuentan, nunca se leen;
 * el ultimo acceso sale de la ultima actividad de sesion.
 */
export async function listAccounts(): Promise<AccountRow[]> {
  await requireAdmin();
  const db = getDb();
  const [users, access, properties, transactions] = await Promise.all([
    db
      .select({
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        createdAt: user.createdAt,
        emailVerified: user.emailVerified,
        banned: user.banned,
        banReason: user.banReason,
      })
      .from(user)
      .orderBy(user.createdAt),
    db.select({ userId: session.userId, last: max(session.updatedAt) }).from(session).groupBy(session.userId),
    db.select({ ownerId: property.ownerId, total: count() }).from(property).groupBy(property.ownerId),
    db.select({ ownerId: transaction.ownerId, total: count() }).from(transaction).groupBy(transaction.ownerId),
  ]);
  const lastAccess = new Map(access.map((row) => [row.userId, row.last]));
  const propertyCount = new Map(properties.map((row) => [row.ownerId, row.total]));
  const transactionCount = new Map(transactions.map((row) => [row.ownerId, row.total]));
  return users.map((row) => ({
    ...row,
    role: row.role === "admin" ? "admin" : "user",
    lastAccessAt: lastAccess.get(row.id) ?? null,
    propertyCount: propertyCount.get(row.id) ?? 0,
    transactionCount: transactionCount.get(row.id) ?? 0,
  }));
}

export type AdminMetrics = {
  users: number;
  signupsLast7Days: number;
  activeLast30Days: number;
  properties: number;
  transactions: number;
};

/** R-USR-18: contadores agregados; ningun dato de negocio individual. */
export async function getMetrics(now: Date = new Date()): Promise<AdminMetrics> {
  await requireAdmin();
  const db = getDb();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const [[users], [signups], [active], [properties], [transactions]] = await Promise.all([
    db.select({ total: count() }).from(user),
    db.select({ total: count() }).from(user).where(gte(user.createdAt, weekAgo)),
    db
      .select({ total: sql<number>`count(distinct ${session.userId})`.mapWith(Number) })
      .from(session)
      .where(gte(session.updatedAt, activeSince(now))),
    db.select({ total: count() }).from(property),
    db.select({ total: count() }).from(transaction),
  ]);
  return {
    users: users?.total ?? 0,
    signupsLast7Days: signups?.total ?? 0,
    activeLast30Days: active?.total ?? 0,
    properties: properties?.total ?? 0,
    transactions: transactions?.total ?? 0,
  };
}

/** Cuenta objetivo de una accion de moderacion; `role` sale de la base, nunca del cliente. */
export async function findAccount(id: string): Promise<{ id: string; role: Role; banned: boolean } | null> {
  await requireAdmin();
  const [row] = await getDb()
    .select({ id: user.id, role: user.role, banned: user.banned })
    .from(user)
    .where(eq(user.id, id))
    .limit(1);
  if (!row) return null;
  return { id: row.id, role: row.role === "admin" ? "admin" : "user", banned: row.banned };
}

export type FeedbackRow = {
  id: string;
  email: string;
  kind: FeedbackKind;
  section: FeedbackSection | null;
  message: string;
  appVersion: string;
  path: string;
  createdAt: Date;
  reviewedAt: Date | null;
};

const FEEDBACK_LIMIT = 200;

/** R-COM-08: lista para el admin, de mas nuevo a mas antiguo, con filtros por tipo y seccion. */
export async function listFeedback(filters: { kind?: FeedbackKind; section?: FeedbackSection }): Promise<FeedbackRow[]> {
  await requireFeedbackAdmin();
  const conditions: SQL[] = [];
  if (filters.kind) conditions.push(eq(feedback.kind, filters.kind));
  if (filters.section) conditions.push(eq(feedback.section, filters.section));
  const rows = await getDb()
    .select({
      id: feedback.id,
      email: user.email,
      kind: feedback.kind,
      section: feedback.section,
      message: feedback.message,
      appVersion: feedback.appVersion,
      path: feedback.path,
      createdAt: feedback.createdAt,
      reviewedAt: feedback.reviewedAt,
    })
    .from(feedback)
    .innerJoin(user, eq(user.id, feedback.ownerId))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(feedback.createdAt))
    .limit(FEEDBACK_LIMIT);
  return rows.map((row) => ({
    ...row,
    kind: parseFeedbackKind(row.kind) ?? "improvement",
    section: (row.section as FeedbackSection | null) ?? null,
  }));
}
