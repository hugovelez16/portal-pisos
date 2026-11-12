import { getTableConfig } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";
import { feedback, user } from "@/server/db/schema";

describe("tabla feedback", () => {
  // R-COM-10, R-USR-25: los comentarios se borran con la cuenta (eliminación inmediata y purga),
  // porque ambas borran la fila de `user` y la clave hacia ella es en cascada.
  it("su clave hacia user.id borra en cascada", () => {
    const toUser = getTableConfig(feedback).foreignKeys.filter((fk) => fk.reference().foreignTable === user);
    expect(toUser).toHaveLength(1);
    expect(toUser[0]!.onDelete).toBe("cascade");
  });
});
