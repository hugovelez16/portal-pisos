import { redirect } from "next/navigation";
import { AuthCard } from "@/features/auth/components/auth-card";
import { GoogleButton } from "@/features/auth/components/google-button";
import { LoginForm } from "@/features/auth/components/login-form";
import { getSessionUser } from "@/server/auth/session";

export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ verificado?: string; recuperada?: string }> }) {
  if (await getSessionUser()) redirect("/panel");

  const { verificado, recuperada } = await searchParams;

  return (
    <AuthCard title="Iniciar sesión">
      {verificado === "1" ? (
        <p role="status" className="rounded-md bg-success/10 p-3 text-sm text-success">
          Correo verificado. Ya puedes iniciar sesión.
        </p>
      ) : null}
      {recuperada === "1" ? (
        <p role="status" className="rounded-md bg-success/10 p-3 text-sm text-success">
          Contraseña guardada. Entra con ella; se han cerrado las demás sesiones.
        </p>
      ) : null}
      <GoogleButton />
      <LoginForm />
    </AuthCard>
  );
}
