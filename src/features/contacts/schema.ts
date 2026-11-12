import { z } from "zod";
import { type ContactError, type ContactField, type ContactInput, validateContactData } from "@/domain/contact";
import { normalizeOptionalText } from "@/domain/property";
import { normalizeRoleName } from "@/domain/contact-role";

const FIELDS = ["name", "roleId", "phone", "email", "notes"] as const;
export type ContactFormField = (typeof FIELDS)[number] | "contact";
export type FieldErrors = Partial<Record<ContactFormField, string>>;

export type ContactFormInput = ContactInput & { roleId: string | null; notes: string | null };

/** R-CON-08: un opcional vacio o de solo espacios se guarda sin valor. */
const optionalText = z
  .string()
  .nullish()
  .transform((value) => normalizeOptionalText(value));

const MESSAGES: Record<ContactError, string> = {
  "name-empty": "Ponle un nombre para encontrarlo en la agenda",
  "phone-invalid": "El teléfono solo lleva dígitos y espacios, con un + opcional al principio (9 a 15 dígitos)",
  "email-invalid": "Escribe un email como nombre@dominio.es",
  "contact-required": "Añade un teléfono o un email: con uno de los dos basta",
};

/**
 * Entrada de alta y edicion de un contacto. No contiene `owner_id` ni `id`: Zod descarta las claves
 * desconocidas, asi que el dueño sale siempre de la sesion (R-CON-02).
 */
export const contactSchema = z
  .object({
    name: z.string("Ponle un nombre para encontrarlo en la agenda"),
    roleId: optionalText,
    phone: optionalText,
    email: optionalText,
    notes: optionalText,
  })
  .transform((value, ctx): ContactFormInput => {
    const fail = (path: ContactFormField, message: string) => ctx.addIssue({ code: "custom", message, path: [path] });
    const checked = validateContactData(value);
    if (!checked.ok) {
      for (const [field, reason] of Object.entries(checked.errors) as [ContactField, ContactError][]) {
        fail(field, MESSAGES[reason]);
      }
      return z.NEVER;
    }
    if (value.roleId !== null && !z.uuid().safeParse(value.roleId).success) {
      fail("roleId", "El rol no existe");
      return z.NEVER;
    }
    return { ...checked.value, roleId: value.roleId, notes: value.notes };
  });

/** Convierte un `FormData` en el objeto que valida `contactSchema` (sin copiar claves ajenas). */
export function formValues(formData: FormData): Record<string, string> {
  const raw: Record<string, string> = {};
  for (const key of FIELDS) {
    const value = formData.get(key);
    raw[key] = typeof value === "string" ? value : "";
  }
  return raw;
}

export function parseContactForm(formData: FormData):
  | { ok: true; data: ContactFormInput }
  | { ok: false; fieldErrors: FieldErrors } {
  const result = contactSchema.safeParse(formValues(formData));
  if (result.success) return { ok: true, data: result.data };
  const fieldErrors: FieldErrors = {};
  for (const issue of result.error.issues) {
    fieldErrors[issue.path[0] as ContactFormField] ??= issue.message;
  }
  return { ok: false, fieldErrors };
}

/** R-CON-26: nombre de rol propio; sin `owner_id`, `id` ni `code` (R-CON-25). */
export const roleSchema = z.object({
  name: z
    .string("Escribe un nombre")
    .transform(normalizeRoleName)
    .refine((value) => value !== "", "Escribe un nombre"),
});

export const idSchema = z.uuid();
