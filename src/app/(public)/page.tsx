import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { LegalLinks } from "@/features/legal/components/legal-links";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-4 py-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Portal Pisos</h1>
        <ThemeToggle />
      </div>
      <p className="text-muted-foreground">Gestiona tus pisos, contratos, inquilinos, gastos e ingresos.</p>
      <Link href="/registro" className={buttonVariants({ size: "lg" })}>
        Crear cuenta
      </Link>
      <Link href="/login" className={buttonVariants({ size: "lg", variant: "outline" })}>
        Iniciar sesión
      </Link>
      <LegalLinks />
    </main>
  );
}
