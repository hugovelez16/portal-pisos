import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { createTenantAction } from "@/features/tenants/actions";
import { EMPTY_TENANT, TenantForm } from "@/features/tenants/components/tenant-form";

export default function NewTenantPage() {
  return (
    <main className="flex flex-col gap-4">
      <Link href="/inquilinos" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Inquilinos
      </Link>
      <h1 className="font-display text-2xl font-semibold">Nuevo inquilino</h1>
      <TenantForm action={createTenantAction} initial={EMPTY_TENANT} submitLabel="Guardar inquilino" cancelHref="/inquilinos" />
    </main>
  );
}
