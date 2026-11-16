import { redirect } from "next/navigation";
import { legacyAdminPath } from "@/features/admin/legacy-paths";
import { requireAdmin } from "@/server/auth/authorization";

export const dynamic = "force-dynamic";

type SearchParams = { pestana?: string; tipo?: string; seccion?: string };

// R-USR-16: un no admin recibe 404 antes de redirigir. Cubre tambien las URL antiguas `?pestana=`.
export default async function AdminPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireAdmin();
  redirect(legacyAdminPath(await searchParams));
}
