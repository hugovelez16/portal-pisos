import { redirect } from "next/navigation";
import { AuthCard } from "@/features/auth/components/auth-card";
import { ResendVerification } from "@/features/auth/components/resend-verification";
import { resolveVerificationLink } from "@/server/auth/verify-link";

export const dynamic = "force-dynamic";

const REASONS = {
  caducado: {
    title: "El enlace ha caducado",
    text: "Los enlaces de verificación duran 24 horas. Pide uno nuevo y ábrelo antes de que caduque.",
  },
  usado: {
    title: "El enlace ya se usó",
    text: "Este enlace ya verificó la cuenta. Si es tu caso, ya puedes iniciar sesión; si no, pide uno nuevo.",
  },
  sustituido: {
    title: "El enlace ya no sirve",
    text: "Pediste un reenvío y solo vale el último enlace que te enviamos. Usa ese o pide uno nuevo.",
  },
  "no-valido": {
    title: "El enlace no es válido",
    text: "No hemos podido comprobar este enlace. Pide uno nuevo.",
  },
} as const;

export default async function VerificarPage({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const { token } = await searchParams;
  const result = await resolveVerificationLink(typeof token === "string" ? token : "");
  // R-USR-48: un enlace vigente verifica la cuenta y lleva al login.
  if (result.status === "verificado") redirect("/login?verificado=1");

  const reason = REASONS[result.status];
  return (
    <AuthCard title={reason.title}>
      <p className="text-sm text-muted-foreground">{reason.text}</p>
      {/* R-USR-53: motivo y botón de reenviar. */}
      <ResendVerification email={result.email} variant="default" />
    </AuthCard>
  );
}
