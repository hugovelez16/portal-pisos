import { CategoriesPanel } from "@/features/categories/components/categories-panel";

export const dynamic = "force-dynamic";

export default function CategoriesPage() {
  return (
    <main className="flex flex-col gap-6">
      <h1 className="font-display text-2xl font-semibold">Categorías</h1>
      <CategoriesPanel />
    </main>
  );
}
