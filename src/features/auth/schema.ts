import { z } from "zod";
import { PASSWORD_MIN_LENGTH } from "@/domain/password";

export const signUpSchema = z.object({
  name: z.string().trim().min(1, "Escribe tu nombre"),
  // R-USR-03: el email se guarda en minusculas y sin espacios.
  email: z.string().trim().toLowerCase().pipe(z.email("Correo electrónico no válido")),
  // R-USR-38
  password: z.string().min(PASSWORD_MIN_LENGTH, `La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres`),
});

// R-USR-49, R-USR-03
export const resendVerificationSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Correo electrónico no válido")),
});

// R-USR-54, R-USR-03
export const requestPasswordResetSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Correo electrónico no válido")),
});

// R-USR-38, R-USR-58
export const resetPasswordSchema = z
  .object({
    token: z.string().min(1, "El enlace no es válido"),
    password: z.string().min(PASSWORD_MIN_LENGTH, `La contraseña necesita al menos ${PASSWORD_MIN_LENGTH} caracteres.`),
    confirm: z.string(),
  })
  .refine((value) => value.password === value.confirm, { path: ["confirm"], message: "Las contraseñas no coinciden" });
