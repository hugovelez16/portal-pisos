import { z } from "zod";
import { SERVICE_TYPES } from "@/domain/lease";
import { isValidDate, isValidReceiptUrl, normalizeOptionalText, parseAmountToCents } from "@/domain/transaction";

const AMOUNT_MESSAGE = "El importe debe ser mayor que 0, con 2 decimales como máximo";

const amount = z.string(AMOUNT_MESSAGE).transform((value, ctx) => {
  const cents = parseAmountToCents(value);
  if (cents === null) {
    ctx.addIssue({ code: "custom", message: AMOUNT_MESSAGE });
    return z.NEVER;
  }
  return cents;
});

const optionalText = z
  .string()
  .nullish()
  .transform((value) => normalizeOptionalText(value));

const lineSchema = z.object({
  // R-MOV-17: la linea repercutida tiene tipo de servicio.
  serviceType: z.enum(SERVICE_TYPES, "Elige un suministro"),
  // R-MOV-19: el uuid se comprueba contra la BD en la action.
  sourceExpenseId: z
    .string()
    .transform((value) => (value.trim() === "" ? null : value.trim()))
    .pipe(z.uuid("Esa factura no es válida").nullable()),
  amountCents: amount,
});

/**
 * Entrada de alta y edicion de un cobro. No contiene `owner_id`, `propertyId`, `leaseId` ni
 * `categoryId`: el dueño sale de la sesion (R-MOV-01) y el inmueble, el contrato y la categoria
 * `rent` salen de la ruta y del contrato (R-MOV-10, R-MOV-38). El importe total no se recibe (R-MOV-18).
 */
export const collectionSchema = z.object({
  // R-MOV-05: se admiten fechas futuras.
  date: z.string("Indica la fecha").refine(isValidDate, "Indica una fecha válida"),
  baseAmountCents: amount,
  lines: z.array(lineSchema),
  // R-MOV-12, R-MOV-13
  receiptUrl: optionalText.refine(
    (value) => value === null || isValidReceiptUrl(value),
    "Escribe un enlace completo que empiece por http:// o https://",
  ),
  notes: optionalText,
});

export type CollectionInput = z.output<typeof collectionSchema>;
export type FieldErrors = Record<string, string>;

/** Convierte un `FormData` en el objeto que valida `collectionSchema` (sin copiar claves ajenas). */
export function collectionValues(formData: FormData): unknown {
  const text = (key: string) => {
    const value = formData.get(key);
    return typeof value === "string" ? value : "";
  };
  const all = (key: string) => formData.getAll(key).map((value) => (typeof value === "string" ? value : ""));
  const types = all("lineServiceType");
  const sources = all("lineSourceExpenseId");
  const amounts = all("lineAmount");
  return {
    date: text("date"),
    baseAmountCents: text("baseAmount"),
    receiptUrl: text("receiptUrl"),
    notes: text("notes"),
    lines: types.map((serviceType, index) => ({
      serviceType,
      sourceExpenseId: sources[index] ?? "",
      amountCents: amounts[index] ?? "",
    })),
  };
}

/** Clave de error de la UI: `date`, `baseAmount`, `receiptUrl`, `line.<i>.amount`, etc. */
function errorKey(path: PropertyKey[]): string {
  if (path[0] === "lines") {
    const field = path[2] === "amountCents" ? "amount" : String(path[2]);
    return `line.${String(path[1])}.${field}`;
  }
  return path[0] === "baseAmountCents" ? "baseAmount" : String(path[0]);
}

export function parseCollectionForm(formData: FormData):
  | { ok: true; data: CollectionInput }
  | { ok: false; fieldErrors: FieldErrors } {
  const result = collectionSchema.safeParse(collectionValues(formData));
  if (result.success) return { ok: true, data: result.data };
  const fieldErrors: FieldErrors = {};
  for (const issue of result.error.issues) fieldErrors[errorKey(issue.path)] ??= issue.message;
  return { ok: false, fieldErrors };
}
