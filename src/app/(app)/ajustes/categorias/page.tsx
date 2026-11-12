import { BASE_CATEGORIES } from "@/domain/category";
import { CategoryList, CreateCategoryForm } from "@/features/categories/components/category-manager";
import { listOwnCategoriesWithUsage } from "@/features/categories/queries";

export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  const own = await listOwnCategoriesWithUsage();
  return (
    <main className="flex flex-col gap-6">
      <h1 className="font-display text-2xl font-semibold">Categorías</h1>

      <section className="grid gap-3">
        <h2 className="font-semibold">Tus categorías</h2>
        <CreateCategoryForm />
        <CategoryList
          rows={own.map((c) => ({
            id: c.id,
            name: c.name,
            kind: c.kind as "income" | "expense",
            archived: c.archivedAt !== null,
            transactions: c.transactions,
          }))}
        />
      </section>

      <section className="grid gap-2">
        <h2 className="font-semibold">Categorías base</h2>
        <p className="text-sm text-muted-foreground">Son comunes a todos los usuarios y no se pueden cambiar.</p>
        <p className="text-sm">{BASE_CATEGORIES.map((c) => c.name).join(", ")}.</p>
      </section>
    </main>
  );
}
