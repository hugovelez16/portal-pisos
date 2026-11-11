import { describe, expect, it } from "vitest";
import { isRole, parseAdminEmails, roleForEmail } from "./roles";

describe("isRole", () => {
  it("acepta solo user y admin", () => {
    expect(isRole("user")).toBe(true);
    expect(isRole("admin")).toBe(true);
    expect(isRole("worker")).toBe(false);
    expect(isRole(undefined)).toBe(false);
  });
});

describe("parseAdminEmails", () => {
  it("separa por comas, recorta y pasa a minusculas", () => {
    expect(parseAdminEmails(" Ana@Mail.com, ,b@mail.com ")).toEqual(["ana@mail.com", "b@mail.com"]);
  });

  it("devuelve una lista vacia si no hay valor", () => {
    expect(parseAdminEmails(undefined)).toEqual([]);
    expect(parseAdminEmails("")).toEqual([]);
  });
});

describe("roleForEmail", () => {
  // R-USR-35
  it("es admin si y solo si el email esta en ADMIN_EMAILS, sin distinguir mayusculas", () => {
    const admins = parseAdminEmails("ana@mail.com");
    expect(roleForEmail("ANA@mail.com", admins)).toBe("admin");
    expect(roleForEmail(" ana@mail.com ", admins)).toBe("admin");
    expect(roleForEmail("otra@mail.com", admins)).toBe("user");
  });

  // R-USR-10, R-USR-35
  it("sin ADMIN_EMAILS nadie es admin", () => {
    expect(roleForEmail("ana@mail.com", [])).toBe("user");
  });
});
