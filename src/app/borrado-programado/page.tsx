import Link from "next/link";
import { formatDeletionDate } from "@/domain/account-deletion";
import { Button } from "@/components/ui/button";
import { AuthCard } from "@/features/auth/components/auth-card";

export const dynamic = "force-dynamic";

/** R-USR-41: confirmacion tras programar el borrado. Las sesiones ya estan cerradas. */
export default async function DeletionScheduledPage({ searchParams }: { searchParams: Promise<{ fecha?: string }> }) {
  const { fecha } = await searchParams;
  const date = fecha ? new Date(fecha) : null;
  const when = date && !Number.isNaN(date.getTime()) ? `el ${formatDeletionDate(date)}` : "dentro de 30 días";

  return (
    <AuthCard title="Hemos programado el borrado">
      <p className="text-sm text-muted-foreground">
        Tu cuenta se borrará {when}. Hemos cerrado tus sesiones. Si cambias de idea, entra antes de esa fecha y se cancela.
      </p>
      <Button asChild variant="outline">
        <Link href="/">Ir al inicio</Link>
      </Button>
    </AuthCard>
  );
}
