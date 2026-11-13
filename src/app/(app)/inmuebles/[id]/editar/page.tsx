import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { canEditProperty } from "@/domain/property";
import { updatePropertyAction } from "@/features/properties/actions";
import { PropertyForm } from "@/features/properties/components/property-form";
import { getProperty } from "@/features/properties/queries";

export const dynamic = "force-dynamic";

export default async function EditPropertyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const current = await getProperty(id);
  // R-INM-23: un inmueble archivado esta en solo lectura.
  if (!canEditProperty(current)) redirect(`/inmuebles/${id}`);

  return (
    <main className="flex flex-col gap-4">
      <Link href={`/inmuebles/${id}`} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> <span data-sensitive>{current.alias}</span>
      </Link>
      <h1 className="font-display text-2xl font-semibold">Editar inmueble</h1>
      <PropertyForm
        action={updatePropertyAction.bind(null, id)}
        initial={current}
        submitLabel="Guardar cambios"
        cancelHref={`/inmuebles/${id}`}
      />
    </main>
  );
}
