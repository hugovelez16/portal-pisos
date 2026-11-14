import { Badge, DetailHeader, DetailItem, DetailSection, formatDate } from "@/components/ui/detail";
import { DocumentLink } from "@/components/ui/document-link";
import { listTenantLeases } from "@/features/leases/queries";
import { getTenant } from "@/features/tenants/queries";
import Link from "next/link";

export const dynamic = "force-dynamic";

const ID_TYPE_LABELS = { dni: "DNI", nie: "NIE", passport: "Pasaporte", other: "Otro" } as const;

/** R-ALQ-02, R-ALQ-05: el inquilino de otro usuario responde 404. */
export default async function TenantDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = await getTenant(id);
  const leases = await listTenantLeases(t.id);

  return (
    <main className="flex flex-col gap-4">
      <DetailHeader
        backHref="/inquilinos"
        backLabel="Inquilinos"
        title={<span data-sensitive>{t.name}</span>}
        badges={t.archivedAt ? <Badge>Archivado</Badge> : undefined}
        editHref={`/inquilinos/${t.id}/editar`}
      />
      <DetailSection title="Datos">
        <DetailItem label="Documento" value={t.idType ? `${ID_TYPE_LABELS[t.idType as keyof typeof ID_TYPE_LABELS] ?? t.idType} ${t.idNumber ?? ""}`.trim() : null} />
        <DetailItem label="Teléfono" value={t.phone} />
        <DetailItem label="Correo electrónico" value={t.email} />
        <div>
          <dt className="text-muted-foreground">Documento de identidad</dt>
          <dd>{t.idDocumentUrl ? <DocumentLink href={t.idDocumentUrl} label="documento de identidad" className="-m-2" /> : <span className="text-muted-foreground">-</span>}</dd>
        </div>
        <DetailItem wide multiline label="Notas" value={t.notes} />
      </DetailSection>
      <section className="grid gap-2">
        <h2 className="font-semibold">Contratos de alquiler</h2>
        {leases.length === 0 ? (
          <p className="text-sm text-muted-foreground">Sin contratos de alquiler.</p>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border bg-card text-card-foreground">
            {leases.map((l) => (
              <li key={l.id} className="p-4">
                <Link href={`/inmuebles/${l.propertyId}/alquiler/${l.id}`} className="font-medium hover:underline">
                  <span data-sensitive>{l.propertyAlias}</span>
                </Link>
                <p data-sensitive className="text-sm text-muted-foreground">
                  {formatDate(l.startDate)} - {formatDate(l.endDate)}
                  {l.terminationDate ? ` · rescindido el ${formatDate(l.terminationDate)}` : ""}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
