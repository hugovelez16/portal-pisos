import { z } from "zod";
import {
  HOLDERS,
  PERIODICITIES,
  SERVICE_TYPES,
  validateHolder,
  validateServiceContractDates,
  type Holder,
  type Periodicity,
  type ServiceType,
} from "@/domain/service-contract";
import { isValidDate, isValidReceiptUrl, normalizeOptionalText, parseAmountToCents } from "@/domain/transaction";

const optionalText = z
  .string()
  .nullish()
  .transform((value) => normalizeOptionalText(value));

const optionalDate = optionalText.refine((value) => value === null || isValidDate(value), "Indica una fecha válida");

const FIELDS = [
  "serviceType",
  "provider",
  "contractNumber",
  "holder",
  "tenantId",
  "holderName",
  "contactId",
  "referenceAmount",
  "periodicity",
  "startDate",
  "endDate",
  "renewalDate",
  "documentUrl",
  "notes",
] as const;
export type ServiceContractField = (typeof FIELDS)[number];
export type FieldErrors = Partial<Record<ServiceContractField, string>>;

export type ServiceContractInput = {
  serviceType: ServiceType;
  provider: string;
  contractNumber: string | null;
  holder: Holder;
  tenantId: string | null;
  holderName: string | null;
  contactId: string | null;
  referenceAmountCents: number | null;
  periodicity: Periodicity | null;
  startDate: string | null;
  endDate: string | null;
  renewalDate: string | null;
  documentUrl: string | null;
  notes: string | null;
};

/**
 * Entrada de alta y edicion de un contrato de servicio. No contiene `owner_id`, `id` ni
 * `propertyId`: Zod descarta las claves desconocidas, asi que el dueño sale siempre de la
 * sesion (R-SRV-02) y el inmueble de la ruta (R-SRV-29).
 */
export const serviceContractSchema = z
  .object({
    // R-SRV-07
    serviceType: z.enum(SERVICE_TYPES, "Elige un tipo de servicio"),
    // R-SRV-09, R-SRV-23
    provider: z
      .string("Indica el proveedor")
      .transform((value) => value.trim())
      .refine((value) => value !== "", "Indica el proveedor"),
    contractNumber: optionalText,
    // R-SRV-08
    holder: z.enum(HOLDERS, "Elige el titular"),
    tenantId: optionalText.refine((value) => value === null || z.uuid().safeParse(value).success, "Elige un inquilino"),
    holderName: optionalText,
    // R-SRV-24
    contactId: optionalText.refine((value) => value === null || z.uuid().safeParse(value).success, "Elige un contacto"),
    referenceAmount: optionalText,
    // R-SRV-12
    periodicity: optionalText.refine(
      (value) => value === null || (PERIODICITIES as readonly string[]).includes(value),
      "Elige una periodicidad válida",
    ),
    startDate: optionalDate,
    endDate: optionalDate,
    renewalDate: optionalDate,
    // R-SRV-13
    documentUrl: optionalText,
    notes: optionalText,
  })
  .transform((value, ctx): ServiceContractInput => {
    const fail = (path: ServiceContractField, message: string) => ctx.addIssue({ code: "custom", message, path: [path] });

    // R-SRV-25, R-SRV-26
    const holderProblem = validateHolder(value);
    if (holderProblem === "tenant-required") fail("tenantId", "Elige el inquilino titular");
    if (holderProblem === "tenant-not-allowed") fail("tenantId", "Solo se indica un inquilino si el titular es el inquilino");
    if (holderProblem === "holder-name-required") fail("holderName", "Indica el nombre del titular");
    if (holderProblem === "holder-name-not-allowed") fail("holderName", "Solo se indica un nombre si el titular es otra persona");

    // R-SRV-11
    const referenceAmountCents = value.referenceAmount === null ? null : parseAmountToCents(value.referenceAmount);
    if (value.referenceAmount !== null && referenceAmountCents === null) {
      fail("referenceAmount", "El importe debe ser mayor que 0, con 2 decimales como máximo");
    }
    // R-SRV-13
    if (value.documentUrl !== null && !isValidReceiptUrl(value.documentUrl)) {
      fail("documentUrl", "Escribe un enlace completo que empiece por http:// o https://");
    }
    // R-SRV-15
    if (validateServiceContractDates(value) === "end-before-start") {
      fail("endDate", "La fecha de baja no puede ser anterior a la de alta");
    }

    return {
      serviceType: value.serviceType,
      provider: value.provider,
      contractNumber: value.contractNumber,
      holder: value.holder,
      tenantId: value.tenantId,
      holderName: value.holderName,
      contactId: value.contactId,
      referenceAmountCents,
      periodicity: value.periodicity as Periodicity | null,
      startDate: value.startDate,
      endDate: value.endDate,
      renewalDate: value.renewalDate,
      documentUrl: value.documentUrl,
      notes: value.notes,
    };
  });

/** Convierte un `FormData` en el objeto que valida `serviceContractSchema` (sin copiar claves ajenas). */
export function formValues(formData: FormData): Record<string, string> {
  const raw: Record<string, string> = {};
  for (const key of FIELDS) {
    const value = formData.get(key);
    raw[key] = typeof value === "string" ? value : "";
  }
  return raw;
}

export function parseServiceContractForm(formData: FormData):
  | { ok: true; data: ServiceContractInput }
  | { ok: false; fieldErrors: FieldErrors } {
  const result = serviceContractSchema.safeParse(formValues(formData));
  if (result.success) return { ok: true, data: result.data };
  const fieldErrors: FieldErrors = {};
  for (const issue of result.error.issues) {
    fieldErrors[issue.path[0] as ServiceContractField] ??= issue.message;
  }
  return { ok: false, fieldErrors };
}
