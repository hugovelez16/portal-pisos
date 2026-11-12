import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { createPropertyAction } from "@/features/properties/actions";
import { PropertyForm } from "@/features/properties/components/property-form";
import { requireUser } from "@/server/auth/authorization";

export const dynamic = "force-dynamic";

export default async function NewPropertyPage() {
  await requireUser();
  return (
    <main className="flex flex-col gap-4">
      <Link href="/inmuebles" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Inmuebles
      </Link>
      <div>
        <h1 className="font-display text-2xl font-semibold">Nuevo inmueble</h1>
        <p className="mt-1 text-sm text-muted-foreground">Con el alias y la dirección basta. Lo demás lo puedes apuntar luego.</p>
      </div>
      <PropertyForm action={createPropertyAction} submitLabel="Guardar inmueble" cancelHref="/inmuebles" />
    </main>
  );
}
