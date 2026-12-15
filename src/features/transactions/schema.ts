import { z } from "zod";
import { linksInput } from "@/domain/links-schema";
import {
  isValidDate,
  normalizeOptionalText,
  parseAmountToCents,
} from "@/domain/transaction";

const optionalText = z
  .string()
  .nullish()
  .transform((value) => normalizeOptionalText(value));

/**
 * Entrada de alta y edicion de un movimiento. No contiene `owner_id` ni `id`: Zod descarta
 * las claves desconocidas, asi que el dueño sale siempre de la sesion (R-MOV-01).
 */
export const transactionSchema = z.object({
  propertyId: z.uuid("Elige un inmueble"),
  // R-MOV-06
  kind: z.enum(["income", "expense"], "Elige si es un ingreso o un gasto"),
  // R-MOV-05: se admiten fechas futuras.
  date: z.string("Indica la fecha").refine(isValidDate, "Indica una fecha válida"),
  // R-MOV-07, R-MOV-08: a centimos enteros.
  amount: z
    .string("Indica el importe")
    .transform((value, ctx) => {
      const cents = parseAmountToCents(value);
      if (cents === null) {
        ctx.addIssue({ code: "custom", message: "El importe debe ser mayor que 0, con 2 decimales como máximo" });
        return z.NEVER;
      }
      return cents;
    }),
  categoryId: z.uuid("Elige una categoría"),
  // R-MOV-09, R-MOV-10: contrato de servicio opcional; se comprueba contra el inmueble en la action.
  serviceContractId: optionalText.refine(
    (value) => value === null || z.uuid().safeParse(value).success,
    "Elige un contrato de servicio",
  ),
  // R-MOV-12, R-ENL-01 a R-ENL-06
  links: linksInput,
  notes: optionalText,
});

export type TransactionInput = z.output<typeof transactionSchema>;
export type FieldErrors = Partial<Record<keyof TransactionInput, string>>;

const FIELDS = Object.keys(transactionSchema.shape);

/** Convierte un `FormData` en el objeto que valida `transactionSchema` (sin copiar claves ajenas). */
export function formValues(formData: FormData): Record<string, string> {
  const raw: Record<string, string> = {};
  for (const key of FIELDS) {
    const value = formData.get(key);
    raw[key] = typeof value === "string" ? value : "";
  }
  return raw;
}

export function parseTransactionForm(formData: FormData):
  | { ok: true; data: TransactionInput }
  | { ok: false; fieldErrors: FieldErrors } {
  const result = transactionSchema.safeParse(formValues(formData));
  if (result.success) return { ok: true, data: result.data };
  const fieldErrors: FieldErrors = {};
  for (const issue of result.error.issues) {
    fieldErrors[issue.path[0] as keyof TransactionInput] ??= issue.message;
  }
  return { ok: false, fieldErrors };
}

/** Filtros de la lista (query string): valores raros se ignoran. */
export const filtersSchema = z.object({
  inmueble: z.uuid().optional().catch(undefined),
  categoria: z.uuid().optional().catch(undefined),
  tipo: z.enum(["income", "expense"]).optional().catch(undefined),
  desde: z.string().refine(isValidDate).optional().catch(undefined),
  hasta: z.string().refine(isValidDate).optional().catch(undefined),
  // R-MOV-47: "sin" lista los gastos que se deberian repercutir y ninguna linea cita.
  repercusion: z.literal("sin").optional().catch(undefined),
});
export type TransactionFilters = z.output<typeof filtersSchema>;

/** Filtros desde el query string (`URLSearchParams` o el objeto de `searchParams`); mismo criterio en lista y CSV. */
export function parseFilters(raw: Record<string, string | undefined>): TransactionFilters {
  return filtersSchema.parse({
    inmueble: raw.inmueble || undefined,
    categoria: raw.categoria || undefined,
    tipo: raw.tipo || undefined,
    desde: raw.desde || undefined,
    hasta: raw.hasta || undefined,
    repercusion: raw.repercusion || undefined,
  });
}
