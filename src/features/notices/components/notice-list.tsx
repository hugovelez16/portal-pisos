import { Bell, FilePenLine, KeyRound } from "lucide-react";
import Link from "next/link";
import type { Notice } from "@/domain/expiry-notice";

function formatDate(iso: string): string {
  const [year, month, day] = iso.split("-");
  return `${day}/${month}/${year}`;
}

function tabHref(notice: Notice): string {
  return `/inmuebles/${notice.propertyId}?pestana=${notice.kind === "lease" ? "alquiler" : "servicios"}`;
}

/** R-USR-32, R-USR-47: avisos del panel; la lista ya viene filtrada por la sesion. */
export function NoticeList({ notices, days }: { notices: Notice[]; days: number }) {
  return (
    <section aria-label="Avisos" className="rounded-xl border border-border bg-card text-card-foreground">
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
        <h2 className="flex items-center gap-2 font-semibold"><Bell className="size-4" aria-hidden="true" /> Avisos</h2>
        <span className="inline-flex items-center rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">{notices.length}</span>
      </div>
      {notices.length === 0 ? (
        <p className="px-4 py-3 text-sm text-muted-foreground">No hay contratos por vencer en los próximos {days} días.</p>
      ) : (
        <ul className="divide-y divide-border">
          {notices.map((notice) => {
            const Icon = notice.kind === "lease" ? KeyRound : FilePenLine;
            return (
              <li key={`${notice.kind}-${notice.id}`} className="flex items-start gap-3 px-4 py-3">
                <Icon className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <Link data-sensitive href={tabHref(notice)} className="text-sm font-medium hover:underline">{notice.label}</Link>
                  <p className="text-sm text-muted-foreground">
                    <span data-sensitive>{notice.propertyAlias}</span> · {notice.kind === "lease" ? "termina" : "vence"} el {formatDate(notice.date)}
                  </p>
                </div>
                <span className="shrink-0 rounded-full border border-border px-2 py-0.5 text-xs font-medium">
                  {notice.days === 0 ? "hoy" : `${notice.days} ${notice.days === 1 ? "día" : "días"}`}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      <p className="border-t border-border px-4 py-3 text-xs text-muted-foreground">
        Avisamos con {days} días de antelación. Puedes cambiarlo entre 7 y 180 en{" "}
        <Link href="/ajustes" className="text-primary underline-offset-4 hover:underline">Ajustes</Link>.
      </p>
    </section>
  );
}
