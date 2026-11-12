import { beforeEach, describe, expect, it, vi } from "vitest";

const writes = vi.fn();
const selectRows = vi.fn();
const findProperty = vi.fn();
const findTenant = vi.fn();
const findServiceContract = vi.fn();
const countContractTransactions = vi.fn();

function chain(result: () => unknown) {
  const node: Record<string, unknown> = {};
  for (const name of ["from", "where", "limit", "values", "set"]) node[name] = () => node;
  node.then = (resolve: (value: unknown) => unknown) => Promise.resolve(result()).then(resolve);
  return node;
}

vi.mock("@/server/auth/authorization", () => ({ requireUser: async () => ({ id: "actor", role: "user" }) }));
vi.mock("@/server/db/client", () => ({
  getDb: () => ({
    select: () => chain(() => selectRows()),
    insert: () => chain(() => writes("insert")),
    update: () => chain(() => writes("update")),
    delete: () => chain(() => writes("delete")),
  }),
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`);
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/features/properties/queries", () => ({ findProperty: (id: string) => findProperty(id) }));
vi.mock("@/features/tenants/queries", () => ({ findTenant: (id: string) => findTenant(id) }));
vi.mock("./queries", () => ({
  findServiceContract: (id: string) => findServiceContract(id),
  countContractTransactions: (id: string) => countContractTransactions(id),
  todayIso: () => "2026-11-12",
}));

import {
  createServiceContractAction,
  deleteServiceContractAction,
  terminateServiceContractAction,
  updateServiceContractAction,
} from "./actions";

const PROPERTY = "11111111-1111-4111-8111-111111111111";
const TENANT = "22222222-2222-4222-8222-222222222222";
const CONTACT = "33333333-3333-4333-8333-333333333333";
const OPEN_PROPERTY = { id: PROPERTY, archivedAt: null };
const CONTRACT = { id: "c1", propertyId: PROPERTY, tenantId: null, startDate: null, endDate: null };

function form(values: Record<string, string> = {}): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries({ serviceType: "water", provider: "Canal", holder: "owner", ...values })) {
    data.set(key, value);
  }
  return data;
}

beforeEach(() => {
  vi.clearAllMocks();
  findProperty.mockResolvedValue(OPEN_PROPERTY);
  findTenant.mockResolvedValue({ id: TENANT, archivedAt: null });
  findServiceContract.mockResolvedValue(CONTRACT);
  countContractTransactions.mockResolvedValue(0);
  selectRows.mockReturnValue([{ id: CONTACT }]);
});

describe("aislamiento por owner_id", () => {
  // R-SRV-05
  it("un contrato de otro usuario o inexistente no se puede modificar, dar de baja ni borrar", async () => {
    findServiceContract.mockResolvedValue(null);
    expect((await updateServiceContractAction("x", null, form()))?.message).toBe("El contrato no existe");
    expect((await terminateServiceContractAction("x"))?.message).toBe("El contrato no existe");
    expect((await deleteServiceContractAction("x"))?.message).toBe("El contrato no existe");
    expect(writes).not.toHaveBeenCalled();
  });
  // R-SRV-06
  it("un inmueble de otro usuario falla como inexistente al crear", async () => {
    findProperty.mockResolvedValue(null);
    expect((await createServiceContractAction(PROPERTY, null, form()))?.message).toBe("El inmueble no existe");
    expect(writes).not.toHaveBeenCalled();
  });
  // R-SRV-24
  it("un contacto de otro usuario falla como inexistente", async () => {
    selectRows.mockReturnValue([]);
    const result = await createServiceContractAction(PROPERTY, null, form({ contactId: CONTACT }));
    expect(result?.fieldErrors?.contactId).toBe("Ese contacto no existe");
    expect(writes).not.toHaveBeenCalled();
  });
  // R-SRV-25
  it("un inquilino de otro usuario falla como inexistente", async () => {
    findTenant.mockResolvedValue(null);
    const result = await createServiceContractAction(PROPERTY, null, form({ holder: "tenant", tenantId: TENANT }));
    expect(result?.fieldErrors?.tenantId).toBe("Ese inquilino no existe");
    expect(writes).not.toHaveBeenCalled();
  });
});

describe("inmueble archivado", () => {
  beforeEach(() => findProperty.mockResolvedValue({ ...OPEN_PROPERTY, archivedAt: new Date() }));
  // R-SRV-20
  it("no admite altas", async () => {
    expect((await createServiceContractAction(PROPERTY, null, form()))?.message).toMatch(/archivado/);
    expect(writes).not.toHaveBeenCalled();
  });
  // R-SRV-31
  it("no admite cambios, bajas ni borrados", async () => {
    expect((await updateServiceContractAction("c1", null, form()))?.message).toMatch(/archivado/);
    expect((await terminateServiceContractAction("c1"))?.message).toMatch(/archivado/);
    expect((await deleteServiceContractAction("c1"))?.message).toMatch(/archivado/);
    expect(writes).not.toHaveBeenCalled();
  });
});

describe("alta, baja y borrado", () => {
  // R-SRV-02, R-SRV-29
  it("el alta usa el inmueble de la ruta y redirige a la pestana", async () => {
    await expect(createServiceContractAction(PROPERTY, null, form({ propertyId: "otro", owner_id: "otro" }))).rejects.toThrow(
      `REDIRECT /inmuebles/${PROPERTY}?pestana=servicios`,
    );
    expect(writes).toHaveBeenCalledWith("insert");
  });
  // R-SRV-17
  it("dar de baja pone la fecha de hoy", async () => {
    expect(await terminateServiceContractAction("c1")).toBeNull();
    expect(writes).toHaveBeenCalledWith("update");
  });
  // R-SRV-15
  it("la baja no puede ser anterior al alta", async () => {
    findServiceContract.mockResolvedValue({ ...CONTRACT, startDate: "2026-12-01" });
    expect((await terminateServiceContractAction("c1"))?.message).toMatch(/anterior/);
    expect(writes).not.toHaveBeenCalled();
  });
  // R-SRV-32
  it("con movimientos enlazados no se borra", async () => {
    countContractTransactions.mockResolvedValue(2);
    expect((await deleteServiceContractAction("c1"))?.message).toMatch(/movimientos enlazados/);
    expect(writes).not.toHaveBeenCalled();
  });
  // R-SRV-33
  it("sin movimientos enlazados se borra", async () => {
    expect(await deleteServiceContractAction("c1")).toBeNull();
    expect(writes).toHaveBeenCalledWith("delete");
  });
});
