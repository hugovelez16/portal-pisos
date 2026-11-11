import { requireAdmin } from "@/server/auth/authorization";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  await requireAdmin();

  return (
    <main className="flex flex-col gap-2">
      <h1 className="text-xl font-semibold">Administración</h1>
      <p className="text-sm text-muted-foreground">El panel de usuarios llega en una issue aparte.</p>
    </main>
  );
}
