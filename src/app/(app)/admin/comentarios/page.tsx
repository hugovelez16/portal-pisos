import { parseFeedbackKind, parseFeedbackSection } from "@/domain/feedback";
import { FeedbackList } from "@/features/admin/components/feedback-list";
import { listFeedback } from "@/features/admin/queries";
import { requireAdmin } from "@/server/auth/authorization";

export const dynamic = "force-dynamic";

type SearchParams = { tipo?: string; seccion?: string };

export default async function AdminFeedbackPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireAdmin();
  const params = await searchParams;
  const kind = parseFeedbackKind(params.tipo) ?? undefined;
  const section = parseFeedbackSection(params.seccion) ?? undefined;
  const rows = await listFeedback({ kind, section });
  return (
    <main className="flex flex-col gap-6">
      <h1 className="font-display text-2xl font-semibold">Administración</h1>
      <section className="flex flex-col gap-3" aria-labelledby="comentarios">
        <h2 id="comentarios" className="text-sm font-medium tracking-wide text-muted-foreground uppercase">Comentarios</h2>
        <FeedbackList rows={rows} kind={kind} section={section} />
      </section>
    </main>
  );
}
