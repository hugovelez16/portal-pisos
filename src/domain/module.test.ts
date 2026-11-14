import { describe, expect, it } from "vitest";
import { canActivateModule, canSeeModule, canUseModule, parseModuleEdit, type ModuleStatus } from "./module";

const user = { role: "user" } as const;
const admin = { role: "admin" } as const;

describe("visibilidad por estado", () => {
  // R-MOD-05
  it("available lo ve todo el mundo", () => {
    expect(canSeeModule(user, { status: "available", betaGranted: false })).toBe(true);
    expect(canSeeModule(admin, { status: "available", betaGranted: false })).toBe(true);
  });

  // R-MOD-05, R-MOD-16
  it("beta lo ven el admin y las cuentas invitadas", () => {
    expect(canSeeModule(user, { status: "beta", betaGranted: true })).toBe(true);
    expect(canSeeModule(user, { status: "beta", betaGranted: false })).toBe(false);
    expect(canSeeModule(admin, { status: "beta", betaGranted: false })).toBe(true);
  });

  // R-MOD-05, R-MOD-16
  it("hidden solo lo ve el admin y la invitacion se ignora", () => {
    expect(canSeeModule(admin, { status: "hidden", betaGranted: false })).toBe(true);
    expect(canSeeModule(user, { status: "hidden", betaGranted: true })).toBe(false);
  });

  // R-MOD-05
  it("disabled no lo ve nadie", () => {
    expect(canSeeModule(admin, { status: "disabled", betaGranted: true })).toBe(false);
    expect(canSeeModule(user, { status: "disabled", betaGranted: true })).toBe(false);
  });

  // R-MOD-16: con otro estado la invitacion se ignora
  it("available ignora betaGranted", () => {
    const status: ModuleStatus = "available";
    expect(canSeeModule(user, { status, betaGranted: true })).toBe(true);
  });
});

describe("activar", () => {
  // R-MOD-08
  it("solo se activa lo que se ve", () => {
    expect(canActivateModule(user, { status: "hidden", betaGranted: false })).toBe(false);
    expect(canActivateModule(user, { status: "beta", betaGranted: false })).toBe(false);
    expect(canActivateModule(user, { status: "beta", betaGranted: true })).toBe(true);
    expect(canActivateModule(user, { status: "available", betaGranted: false })).toBe(true);
  });
});

describe("uso (requireModule)", () => {
  const base = { betaGranted: false, enabled: true } as const;

  // R-MOD-17
  it("sin activar, 404", () => {
    expect(canUseModule(user, { ...base, status: "available", enabled: false })).toBe(false);
  });

  // R-MOD-17
  it("available y activado se usa", () => {
    expect(canUseModule(user, { ...base, status: "available" })).toBe(true);
  });

  // R-MOD-17
  it("disabled no se usa aunque este activado", () => {
    expect(canUseModule(user, { ...base, status: "disabled" })).toBe(false);
    expect(canUseModule(admin, { ...base, status: "disabled" })).toBe(false);
  });

  // R-MOD-17
  it("beta sin invitacion no se usa aunque este activado", () => {
    expect(canUseModule(user, { ...base, status: "beta" })).toBe(false);
    expect(canUseModule(user, { ...base, status: "beta", betaGranted: true })).toBe(true);
  });

  // R-MOD-18
  it("el admin usa hidden y beta si los tiene activados, y no sin activar", () => {
    expect(canUseModule(admin, { ...base, status: "hidden" })).toBe(true);
    expect(canUseModule(admin, { ...base, status: "beta" })).toBe(true);
    expect(canUseModule(admin, { ...base, status: "hidden", enabled: false })).toBe(false);
  });

  // R-MOD-17
  it("hidden activado por un usuario normal no se usa", () => {
    expect(canUseModule(user, { ...base, status: "hidden", betaGranted: true })).toBe(false);
  });
});

describe("edicion del catalogo", () => {
  const valid = { status: "available", name: "Recibos", description: "Genera recibos de cobro", sortOrder: "10" };

  // R-MOD-23
  it("acepta un estado valido, nombre, descripcion y orden entero", () => {
    expect(parseModuleEdit(valid)).toEqual({
      ok: true,
      value: { status: "available", name: "Recibos", description: "Genera recibos de cobro", sortOrder: 10 },
    });
  });

  // R-MOD-05
  it("rechaza un estado desconocido", () => {
    expect(parseModuleEdit({ ...valid, status: "public" }).ok).toBe(false);
  });

  // R-MOD-23
  it("rechaza nombre o descripcion vacios y un orden que no es entero", () => {
    expect(parseModuleEdit({ ...valid, name: "  " }).ok).toBe(false);
    expect(parseModuleEdit({ ...valid, description: "" }).ok).toBe(false);
    expect(parseModuleEdit({ ...valid, sortOrder: "1.5" }).ok).toBe(false);
    expect(parseModuleEdit({ ...valid, sortOrder: "" }).ok).toBe(false);
  });
});
