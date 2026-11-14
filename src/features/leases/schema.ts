import { z } from "zod";
import {
  SERVICE_TYPES,
  hasDuplicates,
  parseDepositToCents,
  validateLeaseDates,
  type ServiceType,
} from "@/domain/lease";
import { isValidDate, isValidReceiptUrl, normalizeOptionalText, parseAmountToCents } from "@/domain/transaction";

const optionalText = z
  .string()
  .nullish()
  .transform((value) => normalizeOptionalText(value));

const FIELDS = [
  "propertyId",
  "startDate",
  "endDate",
  "terminationDate",
  "baseRent",
  "deposit",
  "signedContractUrl",
  "notes",
] as const;
export type LeaseField = (typeof FIELDS)[number] | "passThroughServiceTypes" | "tenantIds";
export type FieldErrors = Partial<Record<LeaseField, string>>;

export type LeaseInput = {
  propertyId: string;
  /** R-ALQ-17: uno o mas cotitulares, sin repetidos. */
  tenantIds: string[];
  startDate: string;
  endDate: string;
  terminationDate: string | null;
  baseRentCents: number;
  depositCents: number | null;
  passThroughServiceTypes: ServiceType[];
  signedContractUrl: string | null;
  notes: string | null;
};

const dateField = (message: string) => z.string(message).refine(isValidDate, message);

/**
 * Entrada de alta y edicion de un contrato. No contiene `owner_id` ni `id`: Zod descarta las
 * claves desconocidas, asi que el dueño sale siempre de la sesion (R-ALQ-02).
 */
export const leaseSchema = z
  .object({
    propertyId: z.uuid("Elige un inmueble"),
    // R-ALQ-17: al menos uno, sin repetidos.
    tenantIds: z.array(z.uuid("Elige un inquilino")).min(1, "Elige al menos un inquilino").default([]),
    startDate: dateField("Indica la fecha de inicio"),
    // R-ALQ-11: obligatoria.
    endDate: dateField("Indica la fecha de fin"),
    terminationDate: optionalText,
    baseRent: z.string("Indica la renta mensual"),
    deposit: optionalText,
    // R-ALQ-07
    signedContractUrl: optionalText,
    notes: optionalText,
    passThroughServiceTypes: z.array(z.string()).default([]),
  })
  .transform((value, ctx): LeaseInput => {
    const fail = (path: LeaseField, message: string) => ctx.addIssue({ code: "custom", message, path: [path] });

    if (value.terminationDate !== null && !isValidDate(value.terminationDate)) {
      fail("terminationDate", "Indica una fecha de rescisión válida");
    } else {
      // R-ALQ-11, R-ALQ-31
      const problem = validateLeaseDates(value);
      if (problem === "end-not-after-start") fail("endDate", "La fecha de fin debe ser posterior a la de inicio");
      if (problem === "termination-out-of-range") {
        fail("terminationDate", "La rescisión debe estar entre el inicio y el fin del contrato");
      }
    }

    // R-ALQ-17
    if (hasDuplicates(value.tenantIds)) fail("tenantIds", "Un inquilino no puede estar repetido");

    // R-ALQ-12
    const baseRentCents = parseAmountToCents(value.baseRent);
    if (baseRentCents === null) fail("baseRent", "La renta debe ser mayor que 0, con 2 decimales como máximo");
    // R-ALQ-34
    const depositCents = value.deposit === null ? null : parseDepositToCents(value.deposit);
    if (value.deposit !== null && depositCents === null) {
      fail("deposit", "La fianza debe ser mayor que 0, con 2 decimales como máximo");
    }
    if (value.signedContractUrl !== null && !isValidReceiptUrl(value.signedContractUrl)) {
      fail("signedContractUrl", "Escribe un enlace completo que empiece por http:// o https://");
    }
    // R-ALQ-19
    const types = value.passThroughServiceTypes;
    if (types.some((type) => !(SERVICE_TYPES as readonly string[]).includes(type)) || hasDuplicates(types)) {
      fail("passThroughServiceTypes", "Los suministros repercutidos no son válidos o están repetidos");
    }

    return {
      propertyId: value.propertyId,
      tenantIds: value.tenantIds,
      startDate: value.startDate,
      endDate: value.endDate,
      terminationDate: value.terminationDate,
      baseRentCents: baseRentCents ?? 0,
      depositCents,
      passThroughServiceTypes: types as ServiceType[],
      signedContractUrl: value.signedContractUrl,
      notes: value.notes,
    };
  });

/** Convierte un `FormData` en el objeto que valida `leaseSchema` (sin copiar claves ajenas). */
export function formValues(formData: FormData): Record<string, string> {
  const raw: Record<string, string> = {};
  for (const key of FIELDS) {
    const value = formData.get(key);
    raw[key] = typeof value === "string" ? value : "";
  }
  raw.passThroughServiceTypes = formData
    .getAll("passThroughServiceTypes")
    .filter((value): value is string => typeof value === "string")
    .join(",");
  raw.tenantIds = formData
    .getAll("tenantIds")
    .filter((value): value is string => typeof value === "string")
    .join(",");
  return raw;
}

export function parseLeaseForm(formData: FormData):
  | { ok: true; data: LeaseInput }
  | { ok: false; fieldErrors: FieldErrors } {
  const raw = formValues(formData);
  const result = leaseSchema.safeParse({
    ...raw,
    passThroughServiceTypes: formData.getAll("passThroughServiceTypes").filter((v) => typeof v === "string"),
    tenantIds: formData.getAll("tenantIds").filter((v) => typeof v === "string"),
  });
  if (result.success) return { ok: true, data: result.data };
  const fieldErrors: FieldErrors = {};
  for (const issue of result.error.issues) {
    fieldErrors[issue.path[0] as LeaseField] ??= issue.message;
  }
  return { ok: false, fieldErrors };
}
