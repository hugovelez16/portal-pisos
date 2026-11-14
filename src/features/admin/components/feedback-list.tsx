import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { FEEDBACK_SECTIONS, replyMailto, type FeedbackKind, type FeedbackSection } from "@/domain/feedback";
import { FEEDBACK_KIND_LABELS, FEEDBACK_SECTION_LABELS } from "@/lib/labels";
import type { FeedbackRow } from "../queries";
import { MarkReviewed } from "./mark-reviewed";

const dateFormat = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Madrid",
});

/** R-COM-08: lista de comentarios con filtros por tipo y seccion. */
export function FeedbackList({
  rows,
  kind,
  section,
}: {
  rows: FeedbackRow[];
  kind?: FeedbackKind;
  section?: FeedbackSection;
}) {
  return (
    <div className="flex flex-col gap-3">
      <form method="get" role="search" aria-label="Filtro de comentarios" className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="pestana" value="comentarios" />
        <label htmlFor="fb-tipo" className="text-sm text-muted-foreground">Tipo</label>
        <Select
          id="fb-tipo"
          name="tipo"
          defaultValue={kind ?? ""}
          className="min-w-40"
          options={[
            { value: "", label: "Todos" },
            { value: "bug", label: FEEDBACK_KIND_LABELS.bug },
            { value: "improvement", label: FEEDBACK_KIND_LABELS.improvement },
            { value: "question", label: FEEDBACK_KIND_LABELS.question },
          ]}
        />
        <label htmlFor="fb-seccion" className="text-sm text-muted-foreground">Sección</label>
        <Select
          id="fb-seccion"
          name="seccion"
          defaultValue={section ?? ""}
          className="min-w-40"
          options={[{ value: "", label: "Todas" }, ...FEEDBACK_SECTIONS.map((value) => ({ value, label: FEEDBACK_SECTION_LABELS[value] }))]}
        />
        <Button type="submit" variant="outline" size="sm">Filtrar</Button>
      </form>

      {rows.length === 0 ? (
        <p className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">No hay comentarios.</p>
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border bg-card text-card-foreground" aria-label="Comentarios">
          {rows.map((row) => (
            <li key={row.id} data-feedback={row.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-1.5 text-sm">
                  <span className="inline-flex rounded-full border border-border px-2.5 py-0.5 text-xs font-semibold">
                    {FEEDBACK_KIND_LABELS[row.kind]}
                  </span>
                  {row.section ? <span className="text-xs text-muted-foreground">Sección: {FEEDBACK_SECTION_LABELS[row.section]}</span> : null}
                  {row.reviewedAt ? (
                    <span className="inline-flex rounded-full bg-success px-2.5 py-0.5 text-xs font-semibold text-success-foreground">Revisado</span>
                  ) : null}
                </p>
                <p data-sensitive className="mt-2 text-sm break-words whitespace-pre-wrap">{row.message}</p>
                <p data-sensitive className="mt-2 text-xs break-all text-muted-foreground">
                  {row.email} · versión {row.appVersion} · {row.path} · {dateFormat.format(row.createdAt)}
                </p>
              </div>
              <div className="flex flex-col items-end gap-2">
                {row.kind === "question" ? (
                  <Button asChild variant="outline" size="sm">
                    <a href={replyMailto(row.email, row.message)}><Mail /> Responder por correo</a>
                  </Button>
                ) : null}
                {row.reviewedAt ? null : <MarkReviewed id={row.id} />}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
