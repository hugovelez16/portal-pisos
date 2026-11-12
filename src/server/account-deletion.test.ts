import { getTableConfig, PgDialect, type PgTable } from "drizzle-orm/pg-core";
import type { SQL } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";
import type { Database } from "@/server/db/client";
import * as schema from "@/server/db/schema";
import { session, user } from "@/server/db/schema";
import {
  deleteAccount,
  dueForDeletion,
  purgeDueAccounts,
  resolveDeletionOnLogin,
  scheduleAccountDeletion,
} from "./account-deletion";

const dialect = new PgDialect();
const render = (condition: SQL) => dialect.sqlToQuery(condition);
const now = new Date("2026-12-12T10:00:00.000Z");

/** Base falsa que registra los borrados (tabla y condicion) y devuelve `deleted` filas. */
function deletingDb(deleted: number) {
  const calls: { table: unknown; condition: SQL }[] = [];
  const db = {
    delete: (table: unknown) => ({
      where: (condition: SQL) => {
        calls.push({ table, condition });
        return { returning: async () => Array.from({ length: deleted }, (_, i) => ({ id: `u${i}` })) };
      },
    }),
  };
  return { db: db as unknown as Database, calls };
}

describe("dueForDeletion", () => {
  // R-USR-42, R-USR-28: solo las cuentas con fecha programada ya llegada (borde incluido)
  it("filtra por deletion_scheduled_at con valor y menor o igual que ahora", () => {
    const query = render(dueForDeletion(now));
    expect(query.sql).toBe('("user"."deletion_scheduled_at" is not null and "user"."deletion_scheduled_at" <= $1)');
    expect([now, now.toISOString()]).toContainEqual(query.params[0]);
  });
});

describe("purgeDueAccounts", () => {
  // R-USR-25, R-USR-42, R-USR-43: borra la fila de `user`; las claves en cascada borran sus datos
  it("borra en un solo paso las cuentas vencidas y devuelve cuántas", async () => {
    const { db, calls } = deletingDb(2);
    expect(await purgeDueAccounts(db, now)).toBe(2);
    expect(calls).toHaveLength(1);
    expect(calls[0]!.table).toBe(user);
    expect(render(calls[0]!.condition).sql).toBe(render(dueForDeletion(now)).sql);
  });
});

describe("claves hacia la cuenta", () => {
  const tables = (Object.values(schema) as unknown[]).filter((value): value is PgTable => {
    try {
      getTableConfig(value as PgTable);
      return true;
    } catch {
      return false;
    }
  });

  // R-USR-25, R-USR-27: toda clave hacia `user` borra en cascada, así que borrar la fila no deja datos
  // y el email (que solo vive en `user`) queda libre para un alta nueva sin datos.
  it("todas las claves foráneas a user.id borran en cascada", () => {
    const toUser = tables.flatMap((table) =>
      getTableConfig(table).foreignKeys.filter((fk) => fk.reference().foreignTable === user),
    );
    expect(toUser.length).toBeGreaterThanOrEqual(10);
    for (const fk of toUser) expect(fk.onDelete).toBe("cascade");
  });

  // R-USR-27: el email es único en `user`; al borrar la fila queda libre para un alta nueva.
  it("el email es único en la tabla user", () => {
    expect(getTableConfig(user).columns.find((c) => c.name === "email")?.isUnique).toBe(true);
  });
});

describe("deleteAccount", () => {
  // R-USR-43, R-USR-28: la eliminación desde /admin borra solo esa cuenta, con la misma función.
  // R-USR-26: es un DELETE real, sin borrado lógico; no hay forma de deshacerlo desde la app.
  it("borra solo la cuenta indicada", async () => {
    const { db, calls } = deletingDb(1);
    expect(await deleteAccount(db, "u1")).toBe(1);
    expect(calls[0]!.table).toBe(user);
    const query = render(calls[0]!.condition);
    expect(query.sql).toBe('"user"."id" = $1');
    expect(query.params).toEqual(["u1"]);
  });
});

describe("scheduleAccountDeletion", () => {
  // R-USR-41: guarda la fecha y cierra todas las sesiones de la cuenta, en una transacción
  it("guarda deletionScheduledAt y borra las sesiones de la cuenta", async () => {
    const sets: unknown[] = [];
    const deletes: { table: unknown; condition: SQL }[] = [];
    const updates: SQL[] = [];
    const tx = {
      update: () => ({
        set: (values: unknown) => {
          sets.push(values);
          return { where: async (condition: SQL) => void updates.push(condition) };
        },
      }),
      delete: (table: unknown) => ({ where: async (condition: SQL) => void deletes.push({ table, condition }) }),
    };
    const db = { transaction: async (fn: (t: typeof tx) => Promise<void>) => fn(tx) } as unknown as Database;
    const at = new Date("2026-12-12T10:00:00.000Z");

    await scheduleAccountDeletion(db, "u1", at);

    expect(sets).toEqual([expect.objectContaining({ deletionScheduledAt: at })]);
    expect(render(updates[0]!).params).toEqual(["u1"]);
    expect(deletes).toHaveLength(1);
    expect(deletes[0]!.table).toBe(session);
    expect(render(deletes[0]!.condition)).toMatchObject({ sql: '"session"."user_id" = $1', params: ["u1"] });
  });
});

describe("resolveDeletionOnLogin", () => {
  function loginDb(scheduled: Date | null | undefined) {
    const sets = vi.fn();
    const db = {
      select: () => ({
        from: () => ({ where: () => ({ limit: async () => (scheduled === undefined ? [] : [{ deletionScheduledAt: scheduled }]) }) }),
      }),
      update: () => ({ set: (values: unknown) => (sets(values), { where: async () => undefined }) }),
    } as unknown as Database;
    return { db, sets };
  }
  const scheduled = new Date("2026-12-12T10:00:00.000Z");

  // R-USR-41: entrar antes de la fecha cancela y deja deletionScheduledAt vacío
  it("antes de la fecha cancela el borrado", async () => {
    const { db, sets } = loginDb(scheduled);
    expect(await resolveDeletionOnLogin(db, "u1", new Date("2026-11-22T10:00:00.000Z"))).toBe("cancelled");
    expect(sets).toHaveBeenCalledWith(expect.objectContaining({ deletionScheduledAt: null }));
  });

  // R-USR-42: llegada la fecha ya no se cancela
  it("con la fecha llegada no cancela y avisa de que vence", async () => {
    const { db, sets } = loginDb(scheduled);
    expect(await resolveDeletionOnLogin(db, "u1", scheduled)).toBe("due");
    expect(sets).not.toHaveBeenCalled();
  });

  // R-USR-41
  it("sin borrado programado no toca nada", async () => {
    for (const value of [null, undefined]) {
      const { db, sets } = loginDb(value);
      expect(await resolveDeletionOnLogin(db, "u1", now)).toBe("none");
      expect(sets).not.toHaveBeenCalled();
    }
  });
});
