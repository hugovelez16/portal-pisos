import { describe, expect, it } from "vitest";
import { canAccessAdminPanel, canAccessOwned, canExportAccount, canLinkContact, canManageFeedback, canViewTechnicalChangelog } from "./policies";

const user = { id: "u1", role: "user" } as const;
const admin = { id: "a1", role: "admin" } as const;

describe("canAccessOwned", () => {
  // R-USR-13
  it("el dueño accede a sus datos", () => {
    expect(canAccessOwned(user, "u1")).toBe(true);
  });

  // R-USR-14
  it("un usuario no accede a los datos de otro", () => {
    expect(canAccessOwned(user, "u2")).toBe(false);
  });

  // R-USR-15
  it("el admin tampoco accede al contenido de otro usuario", () => {
    expect(canAccessOwned(admin, "u1")).toBe(false);
  });

  // R-USR-12
  it("el admin accede a sus propios datos", () => {
    expect(canAccessOwned(admin, "a1")).toBe(true);
  });
});

describe("canAccessAdminPanel", () => {
  // R-USR-16
  it("solo el admin accede a /admin", () => {
    expect(canAccessAdminPanel(admin)).toBe(true);
    expect(canAccessAdminPanel(user)).toBe(false);
  });
});

describe("canLinkContact", () => {
  // R-CON-12
  it("une un contacto y un inmueble del mismo usuario", () => {
    expect(canLinkContact(user, "u1", "u1")).toBe(true);
  });

  // R-CON-12, R-CON-04
  it("rechaza el contacto o el inmueble de otro usuario", () => {
    expect(canLinkContact(user, "u2", "u1")).toBe(false);
    expect(canLinkContact(user, "u1", "u2")).toBe(false);
    expect(canLinkContact(user, "u2", "u2")).toBe(false);
  });

  // R-CON-04, R-CON-05: el admin tampoco ve ni vincula contactos ajenos.
  it("el admin no vincula contactos ni inmuebles de otro usuario", () => {
    expect(canLinkContact(admin, "u1", "u1")).toBe(false);
    expect(canLinkContact(admin, "a1", "a1")).toBe(true);
  });
});

describe("canExportAccount", () => {
  // R-USR-29, R-USR-30
  it("el usuario exporta su propia cuenta", () => {
    expect(canExportAccount(user, "u1")).toBe(true);
    expect(canExportAccount(admin, "a1")).toBe(true);
  });

  // R-USR-30
  it("un usuario no exporta la cuenta de otro", () => {
    expect(canExportAccount(user, "u2")).toBe(false);
  });

  // R-USR-31
  it("el admin no exporta los datos de otra cuenta", () => {
    expect(canExportAccount(admin, "u1")).toBe(false);
  });
});

describe("canManageFeedback", () => {
  // R-COM-08
  it("solo el admin lista y marca como revisados los comentarios", () => {
    expect(canManageFeedback(admin)).toBe(true);
  });

  // R-COM-07, R-COM-08
  it("un usuario normal no lista ni revisa comentarios, ni siquiera los suyos", () => {
    expect(canManageFeedback(user)).toBe(false);
  });
});

// R-USR-16
describe("canViewTechnicalChangelog", () => {
  it("el admin ve el changelog tecnico", () => {
    expect(canViewTechnicalChangelog(admin)).toBe(true);
  });

  it("un usuario normal no lo ve", () => {
    expect(canViewTechnicalChangelog(user)).toBe(false);
  });
});
