import { describe, expect, it } from "vitest";
import { canAccessAdminPanel, canAccessOwned } from "./policies";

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
