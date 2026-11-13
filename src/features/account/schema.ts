import { z } from "zod";
import { PASSWORD_MIN_LENGTH } from "@/domain/password";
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

/** R-USR-40: el email que se escribe para confirmar el borrado de la cuenta. */
export const deletionSchema = z.object({
  email: z.string("Escribe tu email").trim().min(1, "Escribe tu email").max(320, "No es el email de tu cuenta"),
});

const NEW_PASSWORD_MESSAGE = `La contraseña necesita al menos ${PASSWORD_MIN_LENGTH} caracteres.`;
const newPasswordFields = {
  // R-USR-38
  password: z.string("Escribe la contraseña nueva").min(PASSWORD_MIN_LENGTH, NEW_PASSWORD_MESSAGE),
  confirm: z.string("Repite la contraseña"),
};
const confirmMatches = (value: { password: string; confirm: string }) => value.password === value.confirm;
const MISMATCH = { path: ["confirm"], message: "Las contraseñas no coinciden" };

/** R-USR-61: la actual es obligatoria; la nueva cumple R-USR-38 y se repite igual. */
export const changePasswordSchema = z
  .object({ current: z.string("Escribe tu contraseña actual").min(1, "Escribe tu contraseña actual"), ...newPasswordFields })
  .refine(confirmMatches, MISMATCH);

/** R-USR-63: una cuenta sin contraseña la añade sin la actual. */
export const addPasswordSchema = z.object(newPasswordFields).refine(confirmMatches, MISMATCH);
