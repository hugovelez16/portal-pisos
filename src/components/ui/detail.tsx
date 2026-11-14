import { ArrowLeft, Pencil } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

/** AAAA-MM-DD a DD/MM/AAAA. */
export function formatDate(iso: string): string {
  const [year, month, day] = iso.split("-");
  return `${day}/${month}/${year}`;
}

/** Cabecera de una ficha de detalle: enlace de vuelta, titulo, etiquetas y boton Editar (solo si `editHref`). */
export function DetailHeader({
  backHref,
  backLabel,
  title,
  badges,
  subtitle,
  editHref,
}: {
  backHref: string;
  backLabel: ReactNode;
  title: ReactNode;
  badges?: ReactNode;
  subtitle?: ReactNode;
  editHref: string | null;
}) {
  return (
    <>
      <Link href={backHref} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> {backLabel}
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-3xl font-semibold break-words">{title}</h1>
            {badges}
          </div>
          {subtitle ? <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p> : null}
        </div>
        {editHref ? (
          <Button asChild variant="outline" size="sm">
            <Link href={editHref}>
              <Pencil /> Editar
            </Link>
          </Button>
        ) : null}
      </div>
    </>
  );
}

export function Badge({ children }: { children: ReactNode }) {
  return <span className="inline-flex rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">{children}</span>;
}

export function DetailSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border bg-card p-4 text-card-foreground sm:p-6">
      <h2 className="font-semibold">{title}</h2>
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">{children}</dl>
    </section>
  );
}

/** Un campo de solo lectura: sin valor se ve un guion. `href` enlaza el valor a un elemento relacionado. */
export function DetailItem({
  label,
  value,
  href,
  wide,
  multiline,
}: {
  label: string;
  value: ReactNode | null | undefined;
  href?: string;
  wide?: boolean;
  multiline?: boolean;
}) {
  const empty = value === null || value === undefined || value === "";
  return (
    <div className={wide ? "col-span-2" : undefined}>
      <dt className="text-muted-foreground">{label}</dt>
      <dd data-sensitive className={empty ? "text-muted-foreground" : multiline ? "font-medium break-words whitespace-pre-wrap" : "font-medium break-words"}>
        {empty ? "-" : href ? <Link href={href} className="text-primary underline-offset-4 hover:underline">{value}</Link> : value}
      </dd>
    </div>
  );
}
