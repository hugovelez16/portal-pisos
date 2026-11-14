import { House } from "lucide-react";
import Link from "next/link";
import { DetailHeader, DetailItem, DetailSection } from "@/components/ui/detail";
import { findRole, getContact, listContactProperties } from "@/features/contacts/queries";

export const dynamic = "force-dynamic";

/** R-CON-04: el contacto de otro usuario responde 404. */
export default async function ContactDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await getContact(id);
  const [role, properties] = await Promise.all([c.roleId ? findRole(c.roleId) : null, listContactProperties(c.id)]);

  return (
    <main className="flex flex-col gap-4">
      <DetailHeader backHref="/contactos" backLabel="Contactos" title={<span data-sensitive>{c.name}</span>} editHref={`/contactos/${c.id}/editar`} />
      <DetailSection title="Datos">
        <DetailItem label="Rol" value={role?.name} />
        <DetailItem label="Teléfono" value={c.phone} />
        <DetailItem label="Correo electrónico" value={c.email} />
        <DetailItem wide multiline label="Notas" value={c.notes} />
      </DetailSection>
      <section className="grid gap-2">
        <h2 className="font-semibold">Inmuebles</h2>
        {properties.length === 0 ? (
          <p className="text-sm text-muted-foreground">Sin inmuebles. Se vincula desde la pestaña Contactos de cada inmueble.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {properties.map((p) => (
              <li key={p.id}>
                <Link href={`/inmuebles/${p.id}?pestana=contactos`} className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-0.5 text-xs font-semibold hover:bg-accent">
                  <House className="size-3.5" aria-hidden="true" /> <span data-sensitive>{p.alias}</span>
                  {p.archived ? " (archivado)" : ""}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
