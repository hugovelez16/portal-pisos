/**
 * Reglas de Contacto (docs/dominio/contacto.md). Funciones puras: sin I/O.
 */
import type { Decision } from "./property";
import { isValidEmail, isValidPhone, normalizeEmail, normalizeOptionalText, normalizeText } from "./tenant";

export type ContactInput = { name: string; phone: string | null; email: string | null };

export type ContactField = "name" | "phone" | "email" | "contact";
export type ContactError = "name-empty" | "phone-invalid" | "email-invalid" | "contact-required";

/**
 * R-CON-06 a R-CON-10, R-CON-21, R-CON-22: nombre obligatorio, telefono y email normalizados y
 * validados, y al menos uno de los dos. R-CON-23: no se comprueban duplicados.
 */
export function validateContactData(input: {
  name: string;
  phone: string | null | undefined;
  email: string | null | undefined;
}): { ok: true; value: ContactInput } | { ok: false; errors: Partial<Record<ContactField, ContactError>> } {
  const errors: Partial<Record<ContactField, ContactError>> = {};
  // R-CON-07
  const name = normalizeText(input.name);
  // R-CON-08
  const phone = normalizeOptionalText(input.phone);
  const emailRaw = normalizeOptionalText(input.email);
  // R-CON-10
  const email = emailRaw === null ? null : normalizeEmail(emailRaw);

  if (name === "") errors.name = "name-empty";
  if (phone !== null && !isValidPhone(phone)) errors.phone = "phone-invalid";
  if (email !== null && !isValidEmail(email)) errors.email = "email-invalid";
  if (phone === null && email === null) errors.contact = "contact-required";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { name, phone, email } };
}

/**
 * R-CON-17: con el inmueble archivado no se crean ni se quitan vinculos (salvo al borrar el
 * contacto, R-CON-18, que no pasa por aqui). R-CON-14, R-CON-15: un inmueble activo admite
 * cualquier numero de vinculos.
 */
export function canChangePropertyLinks(property: { archivedAt: Date | null }): Decision<"property-archived"> {
  return property.archivedAt === null ? { ok: true } : { ok: false, reason: "property-archived" };
}
