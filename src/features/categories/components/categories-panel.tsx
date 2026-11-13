import { BASE_CATEGORIES } from "@/domain/category";
import { listOwnCategoriesWithUsage } from "../queries";
import { CategoryList, CreateCategoryForm } from "./category-manager";

/** Gestion de categorias (R-MOV-22, R-MOV-23): propias del usuario de la sesion y base de solo lectura. */
export async function CategoriesPanel() {
  const own = await listOwnCategoriesWithUsage();
  return (
    <div className="grid gap-6">
      <section aria-labelledby="categorias-propias" className="grid gap-3">
        <h3 id="categorias-propias" className="font-semibold">Tus categorías</h3>
        <CreateCategoryForm />
        <CategoryList
          rows={own.map((c) => ({
            id: c.id,
            name: c.name,
            kind: c.kind as "income" | "expense",
            archived: c.archivedAt !== null,
            transactions: c.transactions,
            templates: c.templates,
          }))}
        />
      </section>

      <section aria-labelledby="categorias-base" className="grid gap-2">
        <h3 id="categorias-base" className="font-semibold">Categorías base</h3>
        <p className="text-sm text-muted-foreground">Son comunes a todos los usuarios y no se pueden cambiar.</p>
        <p className="text-sm">{BASE_CATEGORIES.map((c) => c.name).join(", ")}.</p>
      </section>
    </div>
  );
}
