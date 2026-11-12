import Link from "next/link";
import { NoticeDaysForm, ProfileForm } from "@/features/account/components/account-forms";
import { getExpiryNoticeDays } from "@/features/account/queries";
import { requireUser } from "@/server/auth/authorization";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const current = await requireUser();
  const days = await getExpiryNoticeDays();
  return (
    <main className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Ajustes</h1>
        <p className="mt-1 text-sm text-muted-foreground">Tu nombre y cuándo avisarte de los vencimientos.</p>
      </div>

      <section aria-labelledby="perfil" className="rounded-xl border border-border bg-card text-card-foreground">
        <div className="border-b border-border p-4 sm:p-6">
          <h2 id="perfil" className="font-display text-xl font-semibold">Perfil</h2>
          <p className="mt-1 text-sm text-muted-foreground">Así te saludamos en la app.</p>
        </div>
        <ProfileForm name={current.name} email={current.email} />
      </section>

      <section aria-labelledby="avisos" className="rounded-xl border border-border bg-card text-card-foreground">
        <div className="border-b border-border p-4 sm:p-6">
          <h2 id="avisos" className="font-display text-xl font-semibold">Avisos de vencimiento</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Te avisamos en el panel cuando un alquiler o un contrato de servicio está por vencer. No enviamos emails.
          </p>
        </div>
        <NoticeDaysForm days={days} />
      </section>

      <p className="text-sm">
        <Link className="text-primary underline-offset-4 hover:underline" href="/ajustes/categorias">Gestionar categorías</Link>
      </p>
    </main>
  );
}
