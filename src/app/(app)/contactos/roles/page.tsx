import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { BASE_CONTACT_ROLES } from "@/domain/contact-role";
import { CreateRoleForm, RoleList } from "@/features/contacts/components/role-manager";
import { listOwnRolesWithUsage } from "@/features/contacts/queries";

export const dynamic = "force-dynamic";

export default async function ContactRolesPage() {
  const own = await listOwnRolesWithUsage();
  return (
    <main className="flex flex-col gap-6">
      <div className="grid gap-2">
        <Link href="/contactos" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Contactos
        </Link>
        <h1 className="font-display text-2xl font-semibold">Roles de contacto</h1>
      </div>

      <section className="grid gap-3">
        <h2 className="font-semibold">Tus roles</h2>
        <p className="text-sm text-muted-foreground">Para oficios que no están en la lista, como butanero o limpieza.</p>
        <CreateRoleForm />
        <RoleList rows={own.map((r) => ({ id: r.id, name: r.name, archived: r.archivedAt !== null, contacts: r.contacts }))} />
      </section>

      <section className="grid gap-2">
        <h2 className="font-semibold">Roles base</h2>
        <p className="text-sm text-muted-foreground">Son comunes a todos los usuarios y no se pueden cambiar.</p>
        <p className="text-sm">{BASE_CONTACT_ROLES.map((r) => r.name).join(", ")}.</p>
      </section>
    </main>
  );
}
