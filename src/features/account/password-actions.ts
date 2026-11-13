"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { signInMethodsFrom } from "@/domain/sign-in-methods";
import { getAuth } from "@/server/auth";
import { requireUser } from "@/server/auth/authorization";
import { addPasswordSchema, changePasswordSchema } from "./schema";

export type PasswordState = {
  ok?: boolean;
  formError?: string;
  fieldErrors?: { current?: string; password?: string; confirm?: string };
} | null;

type Fields = NonNullable<PasswordState>["fieldErrors"];

function fieldErrorsOf(issues: { path: PropertyKey[]; message: string }[]): Fields {
  const errors: NonNullable<Fields> = {};
  for (const issue of issues) {
    const key = issue.path[0];
    if ((key === "current" || key === "password" || key === "confirm") && !errors[key]) errors[key] = issue.message;
  }
  return errors;
}

/**
 * R-USR-61: cambia la contraseña de la cuenta de la sesion pidiendo la actual (Better Auth la comprueba).
 * R-USR-62: cierra las demas sesiones; la actual sigue abierta.
 * R-USR-38: la entrada se valida con Zod antes de llamar a Better Auth.
 */
export async function changePasswordAction(_prev: PasswordState, formData: FormData): Promise<PasswordState> {
  await requireUser();
  const parsed = changePasswordSchema.safeParse({
    current: formData.get("current"),
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) return { fieldErrors: fieldErrorsOf(parsed.error.issues) };
  const auth = getAuth();
  const requestHeaders = await headers();
  try {
    await auth.api.changePassword({
      body: { currentPassword: parsed.data.current, newPassword: parsed.data.password },
      headers: requestHeaders,
    });
  } catch {
    // R-USR-61: la actual equivocada no cambia nada.
    return { fieldErrors: { current: "La contraseña actual no es correcta." } };
  }
  // R-USR-62: no se usa `revokeOtherSessions` de changePassword porque rota el token de esta sesion
  // y Next volveria a pintar la pagina con la cookie vieja, ya revocada, y mandaria al login.
  await auth.api.revokeOtherSessions({ headers: requestHeaders });
  return { ok: true };
}

/**
 * R-USR-63: una cuenta sin contraseña (solo Google) la añade sin pedir la actual.
 * Si ya la tiene, se niega: cambiarla exige la actual (R-USR-61).
 */
export async function addPasswordAction(_prev: PasswordState, formData: FormData): Promise<PasswordState> {
  await requireUser();
  const parsed = addPasswordSchema.safeParse({ password: formData.get("password"), confirm: formData.get("confirm") });
  if (!parsed.success) return { fieldErrors: fieldErrorsOf(parsed.error.issues) };
  const auth = getAuth();
  const requestHeaders = await headers();
  const accounts = await auth.api.listUserAccounts({ headers: requestHeaders });
  if (signInMethodsFrom(accounts.map((account) => account.providerId)).password) {
    return { formError: "Tu cuenta ya tiene contraseña. Para cambiarla, escribe la actual." };
  }
  try {
    await auth.api.setPassword({ body: { newPassword: parsed.data.password }, headers: requestHeaders });
  } catch {
    return { formError: "No se pudo añadir la contraseña. Inténtalo de nuevo." };
  }
  revalidatePath("/ajustes");
  return { ok: true };
}
