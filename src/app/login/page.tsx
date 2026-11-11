import { redirect } from "next/navigation";
import { AuthCard } from "@/features/auth/components/auth-card";
import { GoogleButton } from "@/features/auth/components/google-button";
import { LoginForm } from "@/features/auth/components/login-form";
import { getSessionUser } from "@/server/auth/session";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await getSessionUser()) redirect("/panel");

  return (
    <AuthCard title="Iniciar sesión">
      <GoogleButton />
      <LoginForm />
    </AuthCard>
  );
}
