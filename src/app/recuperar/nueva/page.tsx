import Link from "next/link";
import { AuthCard } from "@/features/auth/components/auth-card";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";
import { resolveResetLink } from "@/server/auth/reset-link";

export const dynamic = "force-dynamic";

const REASONS = {
  caducado: {
    title: "El enlace ha caducado",
    text: "Los enlaces de recuperación duran 1 hora. Pide uno nuevo y ábrelo antes de que caduque.",
  },
  "usado-o-no-valido": {
    title: "El enlace ya no sirve",
    text: "Este enlace ya se usó, lo sustituyó otro más reciente o no es válido. Pide uno nuevo.",
  },
} as const;

export default async function NuevaContrasenaPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { token } = await searchParams;
  const value = typeof token === "string" ? token : "";
  const state = await resolveResetLink(value);

  if (state === "valido") {
    return (
      <AuthCard title="Elige una contraseña nueva">
        <p className="text-sm text-muted-foreground">Úsala la próxima vez que entres.</p>
        <ResetPasswordForm token={value} />
      </AuthCard>
    );
  }

  // R-USR-57: motivo y opción de pedir otro enlace.
  const reason = REASONS[state];
  return (
    <AuthCard title={reason.title}>
      <p className="text-sm text-muted-foreground">{reason.text}</p>
      <Link href="/recuperar" className="text-center text-sm text-foreground underline underline-offset-4">
        Pedir otro enlace
      </Link>
    </AuthCard>
  );
}
