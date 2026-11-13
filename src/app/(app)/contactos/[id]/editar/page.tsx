import { ArrowLeft, House } from "lucide-react";
import Link from "next/link";
import { updateContactAction } from "@/features/contacts/actions";
import { DeleteContactButton } from "@/features/contacts/components/contact-actions";
import { ContactForm } from "@/features/contacts/components/contact-form";
import { getContact, listContactProperties, listRoleOptions } from "@/features/contacts/queries";

export const dynamic = "force-dynamic";

export default async function EditContactPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await getContact(id);
  const [{ base, own }, properties] = await Promise.all([listRoleOptions(c.roleId), listContactProperties(c.id)]);

  return (
    <main className="flex flex-col gap-4">
      <Link href="/contactos" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Contactos
      </Link>
      <h1 className="font-display text-2xl font-semibold">Editar contacto</h1>
      <ContactForm
        action={updateContactAction.bind(null, id)}
        initial={{ name: c.name, roleId: c.roleId ?? "", phone: c.phone ?? "", email: c.email ?? "", notes: c.notes ?? "" }}
        baseRoles={base.map((r) => ({ id: r.id, name: r.name, archived: false }))}
        ownRoles={own.map((r) => ({ id: r.id, name: r.name, archived: r.archivedAt !== null }))}
        submitLabel="Guardar cambios"
        cancelHref="/contactos"
      />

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

      <DeleteContactButton id={c.id} name={c.name} propertyCount={properties.length} />
    </main>
  );
}
