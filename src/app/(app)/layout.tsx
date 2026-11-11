import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { ROLE_LABELS } from "@/lib/labels";
import { requireUser } from "@/server/auth/authorization";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const current = await requireUser();

  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col">
      <header className="flex items-center justify-between border-b px-4 py-3">
        <div>
          <p className="text-sm font-medium">{current.name}</p>
          <p className="text-xs text-muted-foreground">{ROLE_LABELS[current.role]}</p>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <SignOutButton />
        </div>
      </header>
      <nav aria-label="Principal" className="flex flex-wrap gap-1 border-b px-4 py-2 text-sm">
        <Link href="/panel" className="rounded-md px-3 py-1.5 text-muted-foreground hover:bg-accent hover:text-accent-foreground">
          Panel
        </Link>
        <Link href="/inmuebles" className="rounded-md px-3 py-1.5 text-muted-foreground hover:bg-accent hover:text-accent-foreground">
          Inmuebles
        </Link>
        <Link href="/inquilinos" className="rounded-md px-3 py-1.5 text-muted-foreground hover:bg-accent hover:text-accent-foreground">
          Inquilinos
        </Link>
        <Link href="/movimientos" className="rounded-md px-3 py-1.5 text-muted-foreground hover:bg-accent hover:text-accent-foreground">
          Movimientos
        </Link>
        <Link href="/resumen" className="rounded-md px-3 py-1.5 text-muted-foreground hover:bg-accent hover:text-accent-foreground">
          Resumen
        </Link>
        <Link href="/ajustes/categorias" className="rounded-md px-3 py-1.5 text-muted-foreground hover:bg-accent hover:text-accent-foreground">
          Categorías
        </Link>
      </nav>
      <div className="flex-1 px-4 py-6">{children}</div>
    </div>
  );
}
