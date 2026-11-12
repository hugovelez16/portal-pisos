import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { createContactAction } from "@/features/contacts/actions";
import { ContactForm, EMPTY_CONTACT } from "@/features/contacts/components/contact-form";
import { listRoleOptions } from "@/features/contacts/queries";

export const dynamic = "force-dynamic";

export default async function NewContactPage() {
  const { base, own } = await listRoleOptions();
  return (
    <main className="flex flex-col gap-4">
      <Link href="/contactos" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Contactos
      </Link>
      <h1 className="font-display text-2xl font-semibold">Nuevo contacto</h1>
      <ContactForm
        action={createContactAction}
        initial={EMPTY_CONTACT}
        baseRoles={base.map((r) => ({ id: r.id, name: r.name, archived: false }))}
        ownRoles={own.map((r) => ({ id: r.id, name: r.name, archived: r.archivedAt !== null }))}
        submitLabel="Guardar contacto"
        cancelHref="/contactos"
      />
    </main>
  );
}
