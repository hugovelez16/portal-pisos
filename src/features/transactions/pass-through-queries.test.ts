import { PgDialect } from "drizzle-orm/pg-core";
import { beforeEach, describe, expect, it, vi } from "vitest";

const captured: { where: unknown } = { where: null };
let rowsToReturn: unknown[] = [];

vi.mock("@/server/auth/authorization", () => ({ requireUser: async () => ({ id: "actor", role: "user" }) }));
vi.mock("@/server/db/client", () => ({
  getDb: () => ({
    select: () => ({
      from: () => ({
        innerJoin: () => ({
          where: async (condition: unknown) => {
            captured.where = condition;
            return rowsToReturn;
          },
        }),
      }),
    }),
  }),
}));

import { listPassThroughByExpense } from "./queries";

const dialect = new PgDialect();

describe("listPassThroughByExpense", () => {
  beforeEach(() => {
    captured.where = null;
    rowsToReturn = [];
  });

  // R-MOV-45, R-MOV-46: agrega por gasto las lineas que lo citan.
  it("devuelve lo repercutido y los cobros de cada gasto", async () => {
    rowsToReturn = [
      { expenseId: "e1", collectionId: "c1", amountCents: 4000 },
      { expenseId: "e1", collectionId: "c2", amountCents: 1000 },
    ];
    const result = await listPassThroughByExpense(["e1", "e2"]);
    expect(result.get("e1")).toEqual({ amountCents: 5000, collectionIds: ["c1", "c2"] });
    expect(result.has("e2")).toBe(false);
  });

  // R-MOV-02, ADR-0002: la consulta filtra por el dueno de la sesion (el cobro), nunca por datos del cliente.
  it("filtra las lineas por el owner_id de la sesion", async () => {
    await listPassThroughByExpense(["e1"]);
    const { sql, params } = dialect.sqlToQuery(captured.where as never);
    expect(sql).toContain('"transaction"."owner_id"');
    expect(params).toContain("actor");
  });

  // Sin gastos no se consulta nada.
  it("no consulta con una lista vacia", async () => {
    const result = await listPassThroughByExpense([]);
    expect(result.size).toBe(0);
    expect(captured.where).toBeNull();
  });
});
