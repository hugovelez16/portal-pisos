import { PgDialect } from "drizzle-orm/pg-core";
import type { SQL } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";

const dialect = new PgDialect();
const render = (condition: SQL) => dialect.sqlToQuery(condition);

let role: "admin" | "user" = "admin";
const wheres: SQL[] = [];
const sets: unknown[] = [];
const orders: unknown[] = [];

vi.mock("@/server/auth/authorization", () => ({
  requireAdmin: async () => ({ id: "a1", role: "admin" }),
  requireFeedbackAdmin: async () => {
    if (role !== "admin") throw new Error("NEXT_NOT_FOUND");
    return { id: "a1", role: "admin" };
  },
}));
vi.mock("@/server/db/client", () => ({
  getDb: () => ({
    select: () => ({
      from: () => ({
        innerJoin: () => ({
          where: (condition: SQL | undefined) => {
            if (condition) wheres.push(condition);
            return {
              orderBy: (...args: unknown[]) => {
                orders.push(args);
                return { limit: async () => [{ id: "f1" }] };
              },
            };
          },
        }),
      }),
    }),
    update: () => ({
      set: (values: unknown) => {
        sets.push(values);
        return { where: async (condition: SQL) => void wheres.push(condition) };
      },
    }),
  }),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { markFeedbackReviewedAction } from "./actions";
import { listFeedback } from "./queries";

const ID = "7c9e6679-7425-40de-944b-e07fc1f90ae7";

beforeEach(() => {
  role = "admin";
  wheres.length = 0;
  sets.length = 0;
  orders.length = 0;
});

describe("listFeedback", () => {
  // R-COM-08: un usuario normal no lista comentarios
  it("falla para un usuario normal", async () => {
    role = "user";
    await expect(listFeedback({})).rejects.toThrow("NEXT_NOT_FOUND");
  });

  // R-COM-08: de más nuevo a más antiguo
  it("ordena de más nuevo a más antiguo", async () => {
    await listFeedback({});
    expect(render((orders[0] as SQL[])[0]!).sql).toBe('"feedback"."created_at" desc');
  });

  // R-COM-08: filtra por tipo y por sección
  it("filtra por tipo y por sección", async () => {
    await listFeedback({ kind: "bug", section: "panel" });
    const query = render(wheres[0]!);
    expect(query.sql).toContain('"feedback"."kind" = $1');
    expect(query.sql).toContain('"feedback"."section" = $2');
    expect(query.params).toEqual(["bug", "panel"]);
  });

  // R-COM-08: sin filtros no hay condición
  it("sin filtros lista todo", async () => {
    await listFeedback({});
    expect(wheres).toHaveLength(0);
  });
});

describe("markFeedbackReviewedAction", () => {
  // R-COM-08: solo el admin marca como revisado
  it("falla para un usuario normal y no escribe", async () => {
    role = "user";
    await expect(markFeedbackReviewedAction(ID)).rejects.toThrow("NEXT_NOT_FOUND");
    expect(sets).toHaveLength(0);
  });

  // R-COM-09: fija reviewedAt solo si aún no estaba revisado
  it("fija reviewedAt solo en los comentarios sin revisar", async () => {
    await markFeedbackReviewedAction(ID);
    expect(sets[0]).toMatchObject({ reviewedAt: expect.any(Date) });
    const query = render(wheres[0]!);
    expect(query.sql).toContain('"feedback"."id" = $1');
    expect(query.sql).toContain('"feedback"."reviewed_at" is null');
    expect(query.params).toEqual([ID]);
  });

  // R-COM-08: el identificador se valida
  it("rechaza un identificador que no es uuid sin escribir", async () => {
    const state = await markFeedbackReviewedAction("no-es-uuid");
    expect(state?.message).toBeTruthy();
    expect(sets).toHaveLength(0);
  });
});
