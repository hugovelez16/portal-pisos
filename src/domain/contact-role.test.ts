import { describe, expect, it } from "vitest";
import {
  BASE_CONTACT_ROLES,
  canAssignRole,
  decideRoleRemoval,
  isBaseRole,
  normalizeRoleName,
  validateOwnRoleName,
} from "./contact-role";

describe("lista base de roles", () => {
  // R-CON-25
  it("tiene los 6 roles base con codigo unico", () => {
    expect(BASE_CONTACT_ROLES.map((r) => r.code)).toEqual(["plumber", "electrician", "propertyManager", "agency", "insurance", "other"]);
    expect(BASE_CONTACT_ROLES.find((r) => r.code === "propertyManager")?.name).toBe("Administrador de fincas");
  });

  // R-CON-25
  it("un rol base lo ven todos y no se modifica: no tiene dueño", () => {
    expect(isBaseRole({ ownerId: null })).toBe(true);
    expect(isBaseRole({ ownerId: "u1" })).toBe(false);
  });
});

describe("nombre de rol propio", () => {
  // R-CON-26
  it("recorta espacios y rechaza vacio", () => {
    expect(normalizeRoleName("  Butanero ")).toBe("Butanero");
    expect(validateOwnRoleName("   ", [])).toEqual({ ok: false, reason: "empty" });
  });

  // R-CON-26
  it("acepta un nombre nuevo", () => {
    expect(validateOwnRoleName("Butanero", ["Jardinero"])).toEqual({ ok: true });
  });

  // R-CON-26
  it("rechaza el nombre de un rol base sin distinguir mayusculas", () => {
    expect(validateOwnRoleName("fontanero", [])).toEqual({ ok: false, reason: "base-name" });
    expect(validateOwnRoleName("GESTORÍA", [])).toEqual({ ok: false, reason: "base-name" });
  });

  // R-CON-26
  it("rechaza dos propios con el mismo nombre sin distinguir mayusculas", () => {
    expect(validateOwnRoleName("butanero", ["Butanero"])).toEqual({ ok: false, reason: "duplicate" });
  });

  // R-CON-26: al renombrar, `otherNames` ya excluye el propio rol.
  it("permite renombrar un rol al mismo nombre cambiando solo mayusculas", () => {
    expect(validateOwnRoleName("BUTANERO", [])).toEqual({ ok: true });
  });
});

describe("borrar o archivar un rol propio", () => {
  // R-CON-27
  it("sin contactos se borra", () => {
    expect(decideRoleRemoval(0)).toBe("delete");
  });

  // R-CON-27
  it("con contactos se archiva", () => {
    expect(decideRoleRemoval(1)).toBe("archive");
    expect(decideRoleRemoval(5)).toBe("archive");
  });
});

describe("asignar un rol a un contacto", () => {
  const base = { ownerId: null, archivedAt: null };
  const own = { ownerId: "u1", archivedAt: null };

  // R-CON-24
  it("se puede asignar un rol base o un rol propio", () => {
    expect(canAssignRole(base, "u1")).toBe(true);
    expect(canAssignRole(own, "u1")).toBe(true);
  });

  // R-CON-24
  it("un rol de otro usuario no se puede asignar", () => {
    expect(canAssignRole({ ownerId: "u2", archivedAt: null }, "u1")).toBe(false);
  });

  // R-CON-27
  it("un rol archivado deja de ofrecerse para asignar", () => {
    expect(canAssignRole({ ownerId: "u1", archivedAt: new Date() }, "u1")).toBe(false);
  });

  // R-CON-27
  it("un contacto que ya tiene el rol archivado lo conserva", () => {
    expect(canAssignRole({ ownerId: "u1", archivedAt: new Date() }, "u1", { alreadyAssigned: true })).toBe(true);
  });
});
