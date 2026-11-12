import { describe, expect, it } from "vitest";
import { canChangePropertyLinks, validateContactData } from "./contact";

const valid = { name: "Juan Fontanero", phone: "+34 600 123 456", email: null };

describe("datos del contacto", () => {
  // R-CON-06
  it("rechaza un nombre vacio o de solo espacios", () => {
    expect(validateContactData({ ...valid, name: "   " })).toEqual({ ok: false, errors: { name: "name-empty" } });
    expect(validateContactData({ ...valid, name: "" })).toEqual({ ok: false, errors: { name: "name-empty" } });
  });

  // R-CON-07
  it("guarda el nombre sin espacios al principio ni al final", () => {
    const result = validateContactData({ ...valid, name: "  Juan Fontanero  " });
    expect(result).toEqual({ ok: true, value: { name: "Juan Fontanero", phone: "+34 600 123 456", email: null } });
  });

  // R-CON-08
  it("un opcional vacio o de solo espacios se guarda sin valor", () => {
    const result = validateContactData({ name: "Ana", phone: "  ", email: "ana@ejemplo.es" });
    expect(result).toEqual({ ok: true, value: { name: "Ana", phone: null, email: "ana@ejemplo.es" } });
  });

  // R-CON-09
  it("rechaza un email sin dominio completo o con espacios", () => {
    expect(validateContactData({ ...valid, email: "ana@ejemplo" })).toEqual({ ok: false, errors: { email: "email-invalid" } });
    expect(validateContactData({ ...valid, email: "ana ejemplo@x.es" })).toEqual({ ok: false, errors: { email: "email-invalid" } });
    expect(validateContactData({ ...valid, email: "a@@b.es" })).toEqual({ ok: false, errors: { email: "email-invalid" } });
  });

  // R-CON-10
  it("guarda el email en minusculas", () => {
    const result = validateContactData({ name: "Ana", phone: null, email: "Ana@Ejemplo.ES" });
    expect(result).toEqual({ ok: true, value: { name: "Ana", phone: null, email: "ana@ejemplo.es" } });
  });

  // R-CON-21
  it("rechaza un contacto sin telefono ni email", () => {
    expect(validateContactData({ name: "Ana", phone: null, email: null })).toEqual({ ok: false, errors: { contact: "contact-required" } });
    expect(validateContactData({ name: "Ana", phone: " ", email: " " })).toEqual({ ok: false, errors: { contact: "contact-required" } });
  });

  // R-CON-21
  it("basta con el telefono o con el email", () => {
    expect(validateContactData({ name: "Ana", phone: "611222333", email: null }).ok).toBe(true);
    expect(validateContactData({ name: "Ana", phone: null, email: "ana@ejemplo.es" }).ok).toBe(true);
  });

  // R-CON-22
  it("acepta un telefono con + inicial, espacios y entre 9 y 15 digitos", () => {
    expect(validateContactData({ name: "Ana", phone: "+34 600 123 456", email: null }).ok).toBe(true);
  });

  // R-CON-22
  it("rechaza guiones, menos de 9 digitos y un + que no esta al principio", () => {
    for (const phone of ["600-123-456", "12345678", "34+600123456", "1234567890123456"]) {
      expect(validateContactData({ name: "Ana", phone, email: null })).toEqual({ ok: false, errors: { phone: "phone-invalid" } });
    }
  });

  // R-CON-21, R-CON-22
  it("un telefono invalido se rechaza aunque haya email", () => {
    expect(validateContactData({ name: "Ana", phone: "12", email: "ana@ejemplo.es" })).toEqual({ ok: false, errors: { phone: "phone-invalid" } });
  });

  // R-CON-23
  it("no comprueba duplicados: acepta el mismo nombre, telefono o email que otro contacto", () => {
    const first = validateContactData(valid);
    const second = validateContactData(valid);
    expect(first.ok && second.ok).toBe(true);
  });
});

describe("vinculos y archivado del inmueble", () => {
  // R-CON-17
  it("no se crean ni se quitan vinculos de un inmueble archivado", () => {
    expect(canChangePropertyLinks({ archivedAt: new Date() })).toEqual({ ok: false, reason: "property-archived" });
  });

  // R-CON-14, R-CON-15
  it("un inmueble activo admite vinculos", () => {
    expect(canChangePropertyLinks({ archivedAt: null })).toEqual({ ok: true });
  });
});
