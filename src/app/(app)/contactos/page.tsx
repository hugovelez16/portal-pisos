import { Mail, Phone, Plus } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { listContacts, listRoles, NO_ROLE_FILTER } from "@/features/contacts/queries";

export const dynamic = "force-dynamic";

export default async function ContactsPage({ searchParams }: { searchParams: Promise<{ rol?: string }> }) {
  const { rol } = await searchParams;
  const [contacts, roles] = await Promise.all([listContacts(rol), listRoles({ includeArchived: true })]);
  const filtered = Boolean(rol);

  return (
    <main className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-semibold">Contactos</h1>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/contactos/roles">Mis roles</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/contactos/nuevo">
              <Plus /> Añadir
            </Link>
          </Button>
        </div>
      </div>

      <form method="get" className="flex flex-wrap items-center gap-2" role="search" aria-label="Filtro de contactos">
        <label htmlFor="rol" className="text-sm text-muted-foreground">
          Rol
        </label>
        <select
          id="rol"
          name="rol"
          defaultValue={rol ?? ""}
          className="h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs"
        >
          <option value="">Todos</option>
          <option value={NO_ROLE_FILTER}>Sin rol</option>
          {roles.map((role) => (
            <option key={role.id} value={role.id}>
              {role.archivedAt ? `${role.name} (archivado)` : role.name}
            </option>
          ))}
        </select>
        <Button type="submit" variant="outline" size="sm">
          Filtrar
        </Button>
      </form>

      {contacts.length === 0 ? (
        <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">
          {filtered ? "Ningún contacto tiene ese rol." : "Aún no tienes contactos. Añade el primero."}
        </p>
      ) : (
        <ul className="grid gap-3">
          {contacts.map((c) => (
            <li key={c.id}>
              <Link href={`/contactos/${c.id}/editar`} className="block rounded-xl border bg-card p-4 text-card-foreground hover:bg-accent">
                <p className="flex flex-wrap items-center gap-2 font-display text-lg font-semibold">
                  {c.name}
                  {c.roleName ? (
                    <span className="inline-flex rounded-full border border-border px-2.5 py-0.5 font-sans text-xs font-semibold">{c.roleName}</span>
                  ) : null}
                </p>
                <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                  {c.phone ? (
                    <span className="inline-flex items-center gap-1">
                      <Phone className="size-4" aria-hidden="true" /> {c.phone}
                    </span>
                  ) : null}
                  {c.email ? (
                    <span className="inline-flex items-center gap-1 break-all">
                      <Mail className="size-4 shrink-0" aria-hidden="true" /> {c.email}
                    </span>
                  ) : null}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {c.propertyCount === 0 ? "Sin inmuebles" : c.propertyCount === 1 ? "1 inmueble" : `${c.propertyCount} inmuebles`}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-muted-foreground">Un contacto sin inmuebles sigue en tu agenda.</p>
    </main>
  );
}
