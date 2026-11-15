import { normalizeFeedbackPath, sectionFromPath } from "@/domain/feedback";
import { requireUser } from "@/server/auth/authorization";
import { FeedbackForm } from "@/features/feedback/components/feedback-form";

export const dynamic = "force-dynamic";

export default async function FeedbackPage({ searchParams }: { searchParams: Promise<{ desde?: string }> }) {
  const [{ desde }, current] = await Promise.all([searchParams, requireUser()]);
  // R-COM-05, R-COM-11: la ruta de origen fija la seccion por defecto y se guarda con el comentario.
  const path = normalizeFeedbackPath(desde);
  return (
    <main className="flex max-w-2xl flex-col gap-4">
      <div>
        <h1 className="font-display text-2xl font-semibold">Enviar comentario</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Cuéntanos un fallo, propón una mejora o haznos una pregunta. Solo lo lee el administrador y no podrás verlo después.
        </p>
      </div>
      <FeedbackForm defaultSection={sectionFromPath(path)} path={path} email={current.email} />
    </main>
  );
}
