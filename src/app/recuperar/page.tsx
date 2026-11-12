import { redirect } from "next/navigation";
import { AuthCard } from "@/features/auth/components/auth-card";
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";
import { getSessionUser } from "@/server/auth/session";

export const dynamic = "force-dynamic";

export default async function RecuperarPage() {
  if (await getSessionUser()) redirect("/panel");

  return (
    <AuthCard title="¿Olvidaste la contraseña?">
      <p className="text-sm text-muted-foreground">Dinos tu email y te enviamos un enlace para cambiarla.</p>
      <ForgotPasswordForm />
    </AuthCard>
  );
}
