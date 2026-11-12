import { z } from "zod";
import { EXPIRY_NOTICE_MAX_DAYS, EXPIRY_NOTICE_MIN_DAYS, validateExpiryNoticeDays, validateProfileName } from "@/domain/expiry-notice";

/** R-USR-46: `name` obligatorio, sin espacios al principio ni al final. */
export const profileSchema = z.object({
  name: z
    .string("Escribe tu nombre")
    .transform((value) => validateProfileName(value) ?? "")
    .refine((value) => value !== "", "Escribe tu nombre"),
});

const RANGE_MESSAGE = `Indica un número entero de ${EXPIRY_NOTICE_MIN_DAYS} a ${EXPIRY_NOTICE_MAX_DAYS}`;

/** R-USR-46: `expiryNoticeDays` entero de 7 a 180; fuera de rango se rechaza. */
export const noticeSchema = z.object({
  expiryNoticeDays: z
    .string(RANGE_MESSAGE)
    .trim()
    .regex(/^\d+$/, RANGE_MESSAGE)
    .transform(Number)
    .refine(validateExpiryNoticeDays, RANGE_MESSAGE),
});
