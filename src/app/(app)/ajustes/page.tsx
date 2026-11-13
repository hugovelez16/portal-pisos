import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AddPasswordForm, ChangePasswordForm } from "@/features/account/components/access-forms";
import { NoticeDaysForm, ProfileForm } from "@/features/account/components/account-forms";
import { CategoriesPanel } from "@/features/categories/components/categories-panel";
import { DeleteAccount } from "@/features/account/components/delete-account";
import { getExpiryNoticeDays, getSignInMethods } from "@/features/account/queries";
import { requireUser } from "@/server/auth/authorization";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const current = await requireUser();
  const days = await getExpiryNoticeDays();
  const methods = await getSignInMethods();
  return (
    <main className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Ajustes</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Tu nombre, cómo entras, cuándo avisarte de los vencimientos, tus categorías, la copia de tus datos y el borrado de la cuenta.
        </p>
      </div>

      <section aria-labelledby="perfil" className="rounded-xl border border-border bg-card text-card-foreground">
        <div className="border-b border-border p-4 sm:p-6">
          <h2 id="perfil" className="font-display text-xl font-semibold">Perfil</h2>
          <p className="mt-1 text-sm text-muted-foreground">Así te saludamos en la app.</p>
        </div>
        <ProfileForm name={current.name} email={current.email} />
      </section>

      <section aria-labelledby="acceso" className="rounded-xl border border-border bg-card text-card-foreground">
        <div className="border-b border-border p-4 sm:p-6">
          <h2 id="acceso" className="font-display text-xl font-semibold">Acceso</h2>
          <p className="mt-1 text-sm text-muted-foreground">Las formas con las que puedes entrar en tu cuenta.</p>
          {/* R-USR-60 */}
          <ul aria-label="Formas de entrada" className="mt-3 flex flex-wrap gap-2 text-sm">
            {methods.password ? <li className="rounded-full border border-border px-3 py-1">Email y contraseña</li> : null}
            {methods.google ? <li className="rounded-full border border-border px-3 py-1">Google</li> : null}
          </ul>
        </div>
        {methods.password ? <ChangePasswordForm /> : <AddPasswordForm />}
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

      <section aria-labelledby="categorias" className="rounded-xl border border-border bg-card text-card-foreground">
        <div className="border-b border-border p-4 sm:p-6">
          <h2 id="categorias" className="font-display text-xl font-semibold">Categorías</h2>
          <p className="mt-1 text-sm text-muted-foreground">Las que usas para clasificar los movimientos.</p>
        </div>
        <div className="p-4 sm:p-6">
          <CategoriesPanel />
        </div>
      </section>

      <section aria-labelledby="exportar" className="rounded-xl border border-border bg-card text-card-foreground">
        <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h2 id="exportar" className="font-display text-xl font-semibold">Exportar tus datos</h2>
            <p className="mt-1 max-w-xl text-sm text-muted-foreground">
              Un ZIP con un CSV por cada tipo de dato: cuenta, inmuebles, contratos, contactos, inquilinos, movimientos y
              categorías. Se abre en Excel o LibreOffice. No incluye tu contraseña.
            </p>
          </div>
          <Button asChild variant="outline" className="shrink-0">
            {/* R-USR-29, R-USR-45: siempre la cuenta de la sesion. */}
            <a href="/ajustes/exportar" download>
              <Download /> Descargar ZIP
            </a>
          </Button>
        </div>
      </section>

      <section aria-labelledby="borrar" className="rounded-xl border border-destructive/50 bg-card text-card-foreground">
        <div className="p-4 sm:p-6">
          <h2 id="borrar" className="font-display text-xl font-semibold text-destructive">Borrar la cuenta</h2>
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">
            Borra la cuenta y todo lo que hay en ella. Tienes 30 días para arrepentirte: si entras antes, se cancela.
          </p>
        </div>
        <DeleteAccount />
      </section>
    </main>
  );
}
