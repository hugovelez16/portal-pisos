import { z } from "zod";
import { isValidDayOfMonth, startDateMatchesDay, validateTemplateDates } from "@/domain/recurring";
import { PERIODICITIES } from "@/domain/service-contract";
import { isValidDate, normalizeOptionalText, parseAmountToCents } from "@/domain/transaction";

const AMOUNT_MESSAGE = "El importe debe ser mayor que 0, con 2 decimales como máximo";

const optionalText = z
  .string()
  .nullish()
  .transform((value) => normalizeOptionalText(value));

const optionalUuid = (message: string) =>
  optionalText.refine((value) => value === null || z.uuid().safeParse(value).success, message);

const optionalDate = optionalText.refine((value) => value === null || isValidDate(value), "Indica una fecha válida");

/**
 * Entrada de alta y edicion de una plantilla. No contiene `owner_id`, `id` ni `nextDate`: el dueño
 * sale de la sesion (R-REC-01) y `nextDate` lo calcula el sistema (R-REC-15, R-REC-16).
 * El importe vacio se acepta aqui y la action lo exige salvo con `leaseId` (R-REC-05, R-REC-12).
 */
export const templateSchema = z
  .object({
    propertyId: z.uuid("Elige un inmueble"),
    // R-REC-06, R-MOV-06
    kind: z.enum(["income", "expense"], "Elige si es un ingreso o un gasto"),
    categoryId: z.uuid("Elige una categoría"),
    // R-REC-07
    amount: optionalText.transform((value, ctx) => {
      if (value === null) return null;
      const cents = parseAmountToCents(value);
      if (cents === null) {
        ctx.addIssue({ code: "custom", message: AMOUNT_MESSAGE });
        return z.NEVER;
      }
      return cents;
    }),
    // R-REC-08
    periodicity: z.enum(PERIODICITIES, "Elige la periodicidad"),
    // R-REC-09
    dayOfMonth: z.coerce
      .number("Indica un día del 1 al 31")
      .refine(isValidDayOfMonth, "Indica un día del 1 al 31"),
    startDate: z.string("Indica la primera fecha").refine(isValidDate, "Indica una fecha válida"),
    // R-REC-10
    endDate: optionalDate,
    // R-REC-11: se comprueban contra el inmueble en la action.
    serviceContractId: optionalUuid("Elige un contrato de servicio"),
    leaseId: optionalUuid("El contrato de alquiler no es válido"),
    // R-REC-13
    notes: optionalText,
  })
  .superRefine((value, ctx) => {
    const comparable = isValidDate(value.startDate) && isValidDayOfMonth(value.dayOfMonth);
    if (comparable && !startDateMatchesDay(value.startDate, value.dayOfMonth)) {
      ctx.addIssue({ code: "custom", path: ["startDate"], message: "La primera fecha debe caer en el día del mes elegido" });
    }
    if (comparable && validateTemplateDates(value) !== null) {
      ctx.addIssue({ code: "custom", path: ["endDate"], message: "La fecha de fin no puede ser anterior a la primera fecha" });
    }
    if (value.serviceContractId !== null && value.leaseId !== null) {
      ctx.addIssue({ code: "custom", path: ["serviceContractId"], message: "Enlaza un contrato de servicio o uno de alquiler, no los dos" });
    }
  });

export type TemplateInput = z.output<typeof templateSchema>;
export type TemplateFieldErrors = Partial<Record<keyof TemplateInput, string>>;

const FIELDS = [
  "propertyId",
  "kind",
  "categoryId",
  "amount",
  "periodicity",
  "dayOfMonth",
  "startDate",
  "endDate",
  "serviceContractId",
  "leaseId",
  "notes",
] as const;

/** Convierte un `FormData` en el objeto que valida `templateSchema` (sin copiar claves ajenas). */
export function templateValues(formData: FormData): Record<string, string> {
  const raw: Record<string, string> = {};
  for (const key of FIELDS) {
    const value = formData.get(key);
    raw[key] = typeof value === "string" ? value : "";
  }
  return raw;
}

export function parseTemplateForm(formData: FormData):
  | { ok: true; data: TemplateInput }
  | { ok: false; fieldErrors: TemplateFieldErrors } {
  const result = templateSchema.safeParse(templateValues(formData));
  if (result.success) return { ok: true, data: result.data };
  const fieldErrors: TemplateFieldErrors = {};
  for (const issue of result.error.issues) {
    fieldErrors[issue.path[0] as keyof TemplateInput] ??= issue.message;
  }
  return { ok: false, fieldErrors };
}

/** Ocurrencia que se confirma u omite: plantilla y fecha (R-REC-22, R-REC-23). */
export const occurrenceSchema = z.object({
  templateId: z.uuid(),
  date: z.string().refine(isValidDate),
});

/** Lee los campos ocultos de confirmacion; `null` si el formulario no viene de una plantilla. */
export function parseOccurrenceFields(formData: FormData): z.output<typeof occurrenceSchema> | null {
  const templateId = formData.get("recurringTemplateId");
  const date = formData.get("recurringDate");
  if (typeof templateId !== "string" || templateId === "") return null;
  const parsed = occurrenceSchema.safeParse({ templateId, date });
  return parsed.success ? parsed.data : { templateId: "", date: "" };
}
