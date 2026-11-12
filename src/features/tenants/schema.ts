import { z } from "zod";
import {
  ID_TYPES,
  isValidEmail,
  isValidPhone,
  normalizeEmail,
  normalizeIdDocument,
  normalizeOptionalText,
  normalizeText,
  type IdType,
} from "@/domain/tenant";
import { isValidReceiptUrl } from "@/domain/transaction";

/** R-ALQ-06: sin espacios en los extremos; un opcional vacio se guarda sin valor. */
const optionalText = z
  .string()
  .nullish()
  .transform((value) => normalizeOptionalText(value));

const FIELDS = ["name", "idType", "idNumber", "phone", "email", "idDocumentUrl", "notes"] as const;
export type TenantField = (typeof FIELDS)[number];
export type FieldErrors = Partial<Record<TenantField, string>>;

export type TenantInput = {
  name: string;
  idType: IdType | null;
  idNumber: string | null;
  phone: string | null;
  email: string | null;
  idDocumentUrl: string | null;
  notes: string | null;
};

/**
 * Entrada de alta y edicion de un inquilino. No contiene `owner_id` ni `id`: Zod descarta las
 * claves desconocidas, asi que el dueño sale siempre de la sesion (R-ALQ-02).
 */
export const tenantSchema = z
  .object({
    // R-ALQ-09
    name: z
      .string("Indica el nombre")
      .transform(normalizeText)
      .refine((value) => value !== "", "Indica el nombre"),
    idType: optionalText,
    idNumber: optionalText,
    phone: optionalText,
    email: optionalText,
    // R-ALQ-07, R-ALQ-08
    idDocumentUrl: optionalText,
    notes: optionalText,
  })
  .transform((value, ctx): TenantInput => {
    const fail = (path: TenantField, message: string) => ctx.addIssue({ code: "custom", message, path: [path] });

    // R-ALQ-24: tipo y numero van los dos o ninguno.
    let idType: IdType | null = null;
    let idNumber: string | null = null;
    if (value.idType !== null && !(ID_TYPES as readonly string[]).includes(value.idType)) {
      fail("idType", "Elige un tipo de documento");
    } else if (value.idType !== null && value.idNumber === null) {
      fail("idNumber", "Indica el número del documento");
    } else if (value.idType === null && value.idNumber !== null) {
      fail("idType", "Elige el tipo de documento");
    } else if (value.idType !== null && value.idNumber !== null) {
      // R-ALQ-25, R-ALQ-26
      const normalized = normalizeIdDocument(value.idType as IdType, value.idNumber);
      if (normalized.ok) {
        idType = value.idType as IdType;
        idNumber = normalized.value;
      } else {
        fail("idNumber", value.idType === "dni" ? "El DNI no es válido: revisa los dígitos y la letra" : "El NIE no es válido: revisa los dígitos y la letra");
      }
    }

    // R-ALQ-27
    if (value.phone !== null && !isValidPhone(value.phone)) {
      fail("phone", "El teléfono solo lleva dígitos y espacios, con un + opcional al principio (9 a 15 dígitos)");
    }
    const email = value.email === null ? null : normalizeEmail(value.email);
    if (email !== null && !isValidEmail(email)) fail("email", "Escribe un email como nombre@dominio.es");
    if (value.idDocumentUrl !== null && !isValidReceiptUrl(value.idDocumentUrl)) {
      fail("idDocumentUrl", "Escribe un enlace completo que empiece por http:// o https://");
    }

    return {
      name: value.name,
      idType,
      idNumber,
      phone: value.phone,
      email,
      idDocumentUrl: value.idDocumentUrl,
      notes: value.notes,
    };
  });

/** Convierte un `FormData` en el objeto que valida `tenantSchema` (sin copiar claves ajenas). */
export function formValues(formData: FormData): Record<string, string> {
  const raw: Record<string, string> = {};
  for (const key of FIELDS) {
    const value = formData.get(key);
    raw[key] = typeof value === "string" ? value : "";
  }
  return raw;
}

export function parseTenantForm(formData: FormData):
  | { ok: true; data: TenantInput }
  | { ok: false; fieldErrors: FieldErrors } {
  const result = tenantSchema.safeParse(formValues(formData));
  if (result.success) return { ok: true, data: result.data };
  const fieldErrors: FieldErrors = {};
  for (const issue of result.error.issues) {
    fieldErrors[issue.path[0] as TenantField] ??= issue.message;
  }
  return { ok: false, fieldErrors };
}
