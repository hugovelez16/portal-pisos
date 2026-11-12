import { z } from "zod";
import {
  isValidCadastralReference,
  isValidDeedUrl,
  isValidPostalCode,
  normalizeCadastralReference,
  normalizeOptionalText,
  normalizeText,
} from "@/domain/property";
import { OTHER_STREET_TYPE, isListedStreetType } from "@/domain/street-type";

/** R-INM-06, R-INM-07: obligatorio, recortado y sin quedar vacio. */
function required(message: string) {
  return z
    .string(message)
    .transform(normalizeText)
    .refine((value) => value !== "", message);
}

/** R-INM-07, R-INM-08: opcional; vacio o de solo espacios queda sin valor. */
const optionalText = z
  .string()
  .nullish()
  .transform((value) => normalizeOptionalText(value));

/**
 * Entrada de alta y edicion de un inmueble. No contiene `owner_id` ni `id`: Zod descarta
 * las claves desconocidas, asi que el dueño sale siempre de la sesion (R-INM-02, R-INM-03).
 */
const propertyShape = z.object({
  alias: required("Ponle un alias para reconocerlo en las listas"),
  streetType: required("Indica el tipo de vía"),
  streetTypeOther: optionalText,
  streetName: required("Indica el nombre de la vía"),
  streetNumber: required("Indica el número"),
  block: optionalText,
  staircase: optionalText,
  floor: optionalText,
  door: optionalText,
  postalCode: required("Indica el código postal").refine(
    isValidPostalCode,
    "El código postal tiene 5 cifras, por ejemplo 28013",
  ),
  municipality: required("Indica el municipio"),
  province: required("Indica la provincia"),
  addressExtra: optionalText,
  landRegistry: optionalText,
  deedUrl: optionalText.refine(
    (value) => value === null || isValidDeedUrl(value),
    "Escribe un enlace completo que empiece por http:// o https://",
  ),
  cadastralReference: z
    .string()
    .nullish()
    .transform((value) => normalizeCadastralReference(value))
    .refine(
      (value) => value === null || isValidCadastralReference(value),
      "Solo letras y números, 20 en total. Quita los guiones",
    ),
  notes: optionalText,
});

/**
 * R-INM-28: `streetType` es un valor de la lista cerrada o "Otro"; con "Otro", `streetTypeOther`
 * es obligatorio y es lo que se guarda como tipo de via.
 */
export const propertySchema = propertyShape
  .superRefine((data, ctx) => {
    if (data.streetType === OTHER_STREET_TYPE) {
      if (data.streetTypeOther === null) {
        ctx.addIssue({ code: "custom", path: ["streetTypeOther"], message: "Escribe el tipo de vía" });
      }
    } else if (!isListedStreetType(data.streetType)) {
      ctx.addIssue({ code: "custom", path: ["streetType"], message: "Elige un tipo de vía de la lista" });
    }
  })
  .transform(({ streetTypeOther, ...data }) => ({
    ...data,
    streetType: data.streetType === OTHER_STREET_TYPE ? (streetTypeOther ?? "") : data.streetType,
  }));

export type PropertyInput = z.output<typeof propertySchema>;

export type FieldErrors = Partial<Record<keyof PropertyInput | "streetTypeOther", string>>;

/** Convierte un `FormData` en el objeto que valida `propertySchema` (sin copiar claves ajenas). */
export function formValues(formData: FormData): Record<string, string> {
  const raw: Record<string, string> = {};
  for (const key of Object.keys(propertyShape.shape)) {
    const value = formData.get(key);
    raw[key] = typeof value === "string" ? value : "";
  }
  return raw;
}

export function parsePropertyForm(formData: FormData):
  | { ok: true; data: PropertyInput }
  | { ok: false; fieldErrors: FieldErrors } {
  const raw = formValues(formData);
  const result = propertySchema.safeParse(raw);
  if (result.success) return { ok: true, data: result.data };
  const fieldErrors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const key = issue.path[0] as keyof PropertyInput;
    fieldErrors[key] ??= issue.message;
  }
  return { ok: false, fieldErrors };
}
