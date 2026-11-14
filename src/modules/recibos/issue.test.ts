import { describe, expect, it, vi } from "vitest";
import type { Database } from "@/server/db/client";
import { issueReceipt, voidReceipt } from "./issue";

type Call = { op: string; arg?: unknown };

/** Base falsa: anota el orden de las operaciones de la transaccion y responde con el maximo dado. */
function fakeDb(maxNumber: number | null, voidedRows: Array<{ id: string }> = [{ id: "r1" }]) {
  const calls: Call[] = [];
  const tx = {
    execute: vi.fn(async () => {
      calls.push({ op: "lock" });
    }),
    select: vi.fn(() => ({
      from: () => ({
        where: async (arg: unknown) => {
          calls.push({ op: "max", arg });
          return [{ max: maxNumber }];
        },
      }),
    })),
    insert: vi.fn(() => ({
      values: (v: Record<string, unknown>) => {
        calls.push({ op: "insert", arg: v });
        return { returning: async () => [{ id: "new", number: v.number }] };
      },
    })),
  };
  const update = vi.fn(() => ({
    set: (v: unknown) => {
      calls.push({ op: "void", arg: v });
      return { where: () => ({ returning: async () => voidedRows }) };
    },
  }));
  const db = { transaction: async (fn: (t: typeof tx) => unknown) => fn(tx), update } as unknown as Database;
  return { db, calls, update };
}

const data = {
  issueDate: "2026-11-03",
  period: "Noviembre 2026",
  amountCents: 80000,
  concept: "Renta",
  payerNames: "Lucía",
  payerIds: null,
  propertyAddress: "Calle Mayor 12",
  transactionId: null,
};
const issuer = { issuerName: "Ana", issuerId: "12345678Z", issuerAddress: "C/ Sol 1" };

describe("emitir un recibo formal", () => {
  // R-RCB-14, R-RCB-15
  it("bloquea por usuario, lee el maximo y lo inserta en la misma transaccion", async () => {
    const { db, calls } = fakeDb(7);
    const created = await issueReceipt(db, "u1", data, issuer);
    expect(created.number).toBe(8);
    expect(calls.map((c) => c.op)).toEqual(["lock", "max", "insert"]);
  });

  // R-RCB-14
  it("el primer recibo del usuario es el 1", async () => {
    const { db } = fakeDb(null);
    expect((await issueReceipt(db, "u1", data, issuer)).number).toBe(1);
  });

  // R-RCB-02, R-RCB-16
  it("usa el owner_id recibido y copia emisor y datos", async () => {
    const { db, calls } = fakeDb(0);
    await issueReceipt(db, "u1", { ...data, ownerId: "otro" } as typeof data, issuer);
    const inserted = calls.find((c) => c.op === "insert")?.arg as Record<string, unknown>;
    expect(inserted).toMatchObject({ ownerId: "u1", ...issuer, payerNames: "Lucía", propertyAddress: "Calle Mayor 12", amountCents: 80000 });
  });
});

describe("anular un recibo formal", () => {
  // R-RCB-18
  it("pone voidedAt con la fecha dada", async () => {
    const { db, calls } = fakeDb(0);
    const now = new Date("2026-11-14T10:00:00Z");
    expect(await voidReceipt(db, "u1", "r1", now)).toBe(true);
    expect((calls.find((c) => c.op === "void")?.arg as { voidedAt: unknown }).voidedAt).toBeDefined();
  });

  // R-RCB-19
  it("anular dos veces usa coalesce para conservar el primer voidedAt", async () => {
    const { db, calls } = fakeDb(0);
    await voidReceipt(db, "u1", "r1", new Date("2026-11-14T10:00:00Z"));
    await voidReceipt(db, "u1", "r1", new Date("2026-11-15T10:00:00Z"));
    const sets = calls.filter((c) => c.op === "void").map((c) => ((c.arg as { voidedAt: { queryChunks: Array<{ value?: string[] }> } }).voidedAt.queryChunks.flatMap((q) => q.value ?? [])).join(""));
    expect(sets).toHaveLength(2);
    for (const set of sets) expect(set).toContain("coalesce(");
  });

  // R-RCB-03
  it("un recibo ajeno o inexistente devuelve false", async () => {
    const { db } = fakeDb(0, []);
    expect(await voidReceipt(db, "u1", "r1", new Date())).toBe(false);
  });
});
