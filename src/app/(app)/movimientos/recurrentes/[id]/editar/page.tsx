import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { formatCents } from "@/domain/transaction";
import { updateTemplateAction } from "@/features/recurring/actions";
import { TemplateForm } from "@/features/recurring/components/template-form";
import { findTemplate, templateToFormValues } from "@/features/recurring/queries";
import { loadFormOptions } from "@/features/transactions/options";

export const dynamic = "force-dynamic";

/** R-REC-04: la plantilla de otro usuario no existe. R-REC-26: la de un inmueble archivado no se edita. */
export default async function EditTemplatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const template = await findTemplate(id);
  if (!template) notFound();
  if (template.propertyArchived) redirect("/movimientos/recurrentes");
  const options = await loadFormOptions(template.categoryId);
  const properties = options.properties.some((p) => p.id === template.propertyId)
    ? options.properties
    : [...options.properties, { id: template.propertyId, label: template.propertyAlias }];

  return (
    <main className="flex flex-col gap-4">
      <Link href="/movimientos/recurrentes" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Apuntes recurrentes
      </Link>
      <div>
        <h1 className="font-display text-2xl font-semibold">Editar plantilla</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Inmueble: <span data-sensitive>{template.propertyAlias}</span>. Los movimientos ya apuntados no cambian.
        </p>
      </div>
      <TemplateForm
        action={updateTemplateAction.bind(null, template.id)}
        initial={templateToFormValues(template)}
        properties={properties}
        categories={options.categories}
        contracts={options.contracts}
        lockProperty
        leaseSummary={template.lease ? `${formatCents(template.lease.baseRentCents)} al mes` : undefined}
        submitLabel="Guardar cambios"
        cancelHref="/movimientos/recurrentes"
      />
    </main>
  );
}
