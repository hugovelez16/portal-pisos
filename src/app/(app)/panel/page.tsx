import { requireUser } from "@/server/auth/authorization";

export const dynamic = "force-dynamic";

export default async function PanelPage() {
  const current = await requireUser();

  return (
    <main className="flex flex-col gap-2">
      <h1 className="text-xl font-semibold">Hola, {current.name}</h1>
      <p className="text-sm text-muted-foreground">Aquí irán tus pisos.</p>
    </main>
  );
}
