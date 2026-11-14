import { describe, expect, it } from "vitest";
import { parseTenantForm } from "./schema";

function form(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

describe("parseTenantForm", () => {
  // R-ALQ-09
  it("rechaza un nombre vacio o de solo espacios", () => {
    const result = parseTenantForm(form({ name: "   " }));
    expect(result.ok).toBe(false);
  });
  // R-ALQ-02: el owner_id del formulario se ignora
  it("descarta owner_id y claves ajenas", () => {
    const result = parseTenantForm(form({ name: "Ana", owner_id: "otro", ownerId: "otro" }));
    expect(result.ok && Object.keys(result.data)).not.toContain("ownerId");
    expect(result.ok && Object.keys(result.data)).not.toContain("owner_id");
  });
  // R-ALQ-24
  it("idType sin idNumber se rechaza y al reves", () => {
    expect(parseTenantForm(form({ name: "Ana", idType: "dni" })).ok).toBe(false);
    expect(parseTenantForm(form({ name: "Ana", idNumber: "12345678Z" })).ok).toBe(false);
  });
  // R-ALQ-25
  it("DNI normalizado y con letra de control", () => {
    const ok = parseTenantForm(form({ name: "Ana", idType: "dni", idNumber: "12345678-z" }));
    expect(ok.ok && ok.data.idNumber).toBe("12345678Z");
    expect(parseTenantForm(form({ name: "Ana", idType: "dni", idNumber: "12345678A" })).ok).toBe(false);
  });
  // R-ALQ-26
  it("pasaporte acepta texto libre", () => {
    const ok = parseTenantForm(form({ name: "Ana", idType: "passport", idNumber: "AB 123456" }));
    expect(ok.ok && ok.data.idNumber).toBe("AB 123456");
  });
  // R-ALQ-27
  it("email en minusculas y telefono validado", () => {
    const ok = parseTenantForm(form({ name: "Ana", email: "Ana@Ejemplo.ES", phone: "+34 600 123 456" }));
    expect(ok.ok && ok.data.email).toBe("ana@ejemplo.es");
    expect(parseTenantForm(form({ name: "Ana", phone: "600-123-456" })).ok).toBe(false);
    expect(parseTenantForm(form({ name: "Ana", email: "ana@ejemplo" })).ok).toBe(false);
  });
  // R-ALQ-06, R-ALQ-07
  it("un opcional vacio queda sin valor y la URL debe ser http(s)", () => {
    const ok = parseTenantForm(form({ name: " Ana ", notes: "   " }));
    expect(ok.ok && ok.data.notes).toBeNull();
    expect(ok.ok && ok.data.name).toBe("Ana");
    expect(parseTenantForm(form({ name: "Ana", links: JSON.stringify([{ name: "DNI", url: "file:///C:/dni.pdf" }]) })).ok).toBe(false);
  });
});
