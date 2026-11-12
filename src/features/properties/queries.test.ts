import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/auth/authorization", () => ({ requireUser: async () => ({ id: "actor", role: "user" }) }));
vi.mock("@/server/db/client", () => ({
  getDb: () => ({ select: () => ({ from: () => ({ where: async () => [{ total: 0 }] }) }) }),
}));
vi.mock("next/navigation", () => ({ notFound: vi.fn() }));
vi.mock("@/features/leases/queries", () => ({ countPropertyLeases: async () => ({ total: 0, currentOrFuture: 0 }) }));
vi.mock("@/features/service-contracts/queries", () => ({ countPropertyServiceContracts: async () => 2 }));

import { canDeleteProperty } from "@/domain/property";
import { getPropertyAssociations } from "./queries";

describe("asociaciones del inmueble", () => {
  // R-INM-14: un contrato de servicio, aunque este de baja, impide borrar el inmueble.
  it("cuentan los contratos de servicio y bloquean el borrado", async () => {
    const associations = await getPropertyAssociations("p1");
    expect(associations.serviceContracts).toBe(2);
    expect(canDeleteProperty(associations)).toEqual({ ok: false, reason: "has-associations" });
  });
});
