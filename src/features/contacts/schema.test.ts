import { describe, expect, it } from "vitest";
import { contactSchema, parseContactForm, roleSchema } from "./schema";

const ROLE = "6f1c7d3e-3b1a-4a2e-9c55-0e6a5f4d2b11";

describe("contactSchema", () => {
  // R-CON-02: no hay clave `owner_id` en la entrada; Zod descarta la que llegue.
  it("descarta owner_id e id de la peticion", () => {
    const parsed = contactSchema.parse({ name: "Ana", phone: "611222333", owner_id: "otro", ownerId: "otro", id: "x" });
    expect(parsed).toEqual({ name: "Ana", phone: "611222333", email: null, roleId: null, notes: null });
  });

  // R-CON-06, R-CON-07
  it("recorta el nombre y rechaza uno vacio", () => {
    expect(contactSchema.parse({ name: "  Juan  ", phone: "611222333" }).name).toBe("Juan");
    expect(contactSchema.safeParse({ name: "   ", phone: "611222333" }).success).toBe(false);
  });

  // R-CON-10, R-CON-21
  it("guarda el email en minusculas y exige telefono o email", () => {
    expect(contactSchema.parse({ name: "Ana", email: "Ana@Ejemplo.ES" }).email).toBe("ana@ejemplo.es");
    const result = contactSchema.safeParse({ name: "Ana" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["contact"]);
  });

  // R-CON-22
  it("rechaza un telefono con guiones", () => {
    const result = contactSchema.safeParse({ name: "Ana", phone: "600-123-456" });
    expect(result.error?.issues[0]?.path).toEqual(["phone"]);
  });

  // R-CON-24
  it("el rol es opcional y debe ser un identificador", () => {
    expect(contactSchema.parse({ name: "Ana", phone: "611222333", roleId: ROLE }).roleId).toBe(ROLE);
    expect(contactSchema.parse({ name: "Ana", phone: "611222333", roleId: "" }).roleId).toBeNull();
    expect(contactSchema.safeParse({ name: "Ana", phone: "611222333", roleId: "no-es-uuid" }).success).toBe(false);
  });

  // R-CON-08
  it("las notas vacias se guardan sin valor", () => {
    expect(contactSchema.parse({ name: "Ana", phone: "611222333", notes: "  " }).notes).toBeNull();
  });
});

describe("parseContactForm", () => {
  it("devuelve un error por campo", () => {
    const form = new FormData();
    form.set("name", " ");
    form.set("phone", "12");
    const result = parseContactForm(form);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.fieldErrors).sort()).toEqual(["name", "phone"]);
  });
});

describe("roleSchema", () => {
  // R-CON-26
  it("exige un nombre recortado", () => {
    expect(roleSchema.parse({ name: "  Butanero " })).toEqual({ name: "Butanero" });
    expect(roleSchema.safeParse({ name: "  " }).success).toBe(false);
  });
});
