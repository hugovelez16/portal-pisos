import { requireModule, requireUser } from "@/server/auth/authorization";

export const dynamic = "force-dynamic";

/** Pagina del modulo de prueba (R-MOD-17): solo responde si la fila existe, esta visible y activada. */
export default async function TestModulePage() {
  const actor = await requireUser();
  await requireModule(actor, "prueba");
  return (
    <main>
      <h1 className="font-display text-2xl font-semibold">Módulo de prueba</h1>
    </main>
  );
}
