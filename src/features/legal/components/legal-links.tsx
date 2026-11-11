import Link from "next/link";
import { LEGAL_PAGES } from "@/lib/legal";

export function LegalLinks({ label = "Páginas legales" }: { label?: string }) {
  return (
    <nav aria-label={label} className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {LEGAL_PAGES.map((page) => (
        <Link key={page.href} href={page.href} className="hover:text-foreground">
          {page.label}
        </Link>
      ))}
    </nav>
  );
}
