import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { LEGAL, LEGAL_PAGES } from "@/lib/legal";
import { LegalLinks } from "./legal-links";

export function LegalPage({ title, current, children }: { title: string; current: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col px-4">
      <header className="flex items-center justify-between border-b py-3">
        <Link href="/" className="text-lg font-semibold">
          Portal Pisos
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/login" className="text-sm text-muted-foreground hover:text-foreground">
            Entrar
          </Link>
        </div>
      </header>
      <main className="flex-1 py-8">
        <nav aria-label="Textos legales" className="mb-8 inline-flex rounded-lg bg-muted p-1 text-sm text-muted-foreground">
          {LEGAL_PAGES.map((page) => (
            <Link
              key={page.href}
              href={page.href}
              aria-current={page.href === current ? "page" : undefined}
              className={
                page.href === current
                  ? "rounded-md bg-background px-3 py-1 font-medium text-foreground shadow-sm"
                  : "rounded-md px-3 py-1 hover:text-foreground"
              }
            >
              {page.label}
            </Link>
          ))}
        </nav>
        <article className="space-y-6 text-sm leading-relaxed">
          <div>
            <h1 className="text-3xl font-semibold">{title}</h1>
            <p className="mt-1 text-muted-foreground">Última actualización: {LEGAL.actualizado}</p>
          </div>
          {children}
        </article>
      </main>
      <footer className="border-t py-4">
        <LegalLinks />
      </footer>
    </div>
  );
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-xl font-semibold">{title}</h2>
      <div className="space-y-2 text-muted-foreground">{children}</div>
    </section>
  );
}
