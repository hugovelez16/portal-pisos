import { z } from "zod";
import { parseAdminEmails } from "@/domain/roles";

const emptyAsUndefined = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === "" ? undefined : value), schema);

const configSchema = z.object({
  DATABASE_URL: z.string().url(),
  BETTER_AUTH_SECRET: z.string().min(32, "BETTER_AUTH_SECRET debe tener al menos 32 caracteres"),
  BETTER_AUTH_URL: z.string().url(),
  // R-USR-35: lista de emails (separados por comas) con rol admin.
  ADMIN_EMAILS: z
    .string()
    .optional()
    .transform((value) => parseAdminEmails(value)),
  // El rate limit de Better Auth sigue activo por defecto; el e2e lo apaga porque lanza muchos logins desde una IP.
  AUTH_RATE_LIMIT: z.enum(["on", "off"]).default("on"),
  // R-USR-06: la cadena vacia (como en .env.example) cuenta como no definida.
  GOOGLE_CLIENT_ID: emptyAsUndefined(z.string().min(1).optional()),
  GOOGLE_CLIENT_SECRET: emptyAsUndefined(z.string().min(1).optional()),
  // ADR-0004: SMTP para los correos de verificacion y recuperacion (R-USR-04, R-USR-07). Todas o ninguna.
  SMTP_HOST: emptyAsUndefined(z.string().min(1).optional()),
  SMTP_PORT: emptyAsUndefined(z.coerce.number().int().min(1).max(65535).optional()),
  SMTP_USER: emptyAsUndefined(z.string().min(1).optional()),
  SMTP_PASSWORD: emptyAsUndefined(z.string().min(1).optional()),
  SMTP_FROM: emptyAsUndefined(z.string().min(1).optional()),
}).refine((value) => Boolean(value.GOOGLE_CLIENT_ID) === Boolean(value.GOOGLE_CLIENT_SECRET), {
  message: "GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET: las dos o ninguna (falta GOOGLE_CLIENT_SECRET o GOOGLE_CLIENT_ID)",
  path: ["GOOGLE_CLIENT_SECRET"],
}).refine(
  (value) => {
    const set = [value.SMTP_HOST, value.SMTP_PORT, value.SMTP_USER, value.SMTP_PASSWORD, value.SMTP_FROM].filter(
      (item) => item !== undefined,
    );
    return set.length === 0 || set.length === 5;
  },
  {
    message: "SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD y SMTP_FROM: todas o ninguna",
    path: ["SMTP_HOST"],
  },
);

export type AppConfig = z.infer<typeof configSchema>;

export function parseConfig(env: Record<string, string | undefined>): AppConfig {
  const result = configSchema.safeParse(env);
  if (!result.success) {
    const detail = result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ");
    throw new Error(`Configuracion invalida: ${detail}`);
  }
  return result.data;
}

let cached: AppConfig | undefined;

/** Lectura perezosa: el build de Next no necesita variables de entorno. */
export function getConfig(): AppConfig {
  cached ??= parseConfig(process.env);
  return cached;
}
