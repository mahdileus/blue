import { FiGrid } from "react-icons/fi";
import CategoryCard from "./CategoryCard";
import { categoriesData, getCategoryHref } from "./categoriesData";

export default function Categories({ categories }) {
  const source = Array.isArray(categories) ? categories : categoriesData;
  const items = source
    .filter(category => getCategoryHref(category))
    .map(category => {
      const defaults = categoriesData.find(item => item.slug === category.slug);
      return { ...defaults, ...category, icon: category.icon || defaults?.icon };
    });
  if (!items.length) return null;

  return (
    <section dir="rtl" aria-labelledby="home-categories-title" className="container mt-10 font-yekan-bakh md:mt-16">
      <header className="sr-only">
        <FiGrid aria-hidden="true" className="size-5 shrink-0 text-action" />
        <h2 id="home-categories-title" className="text-lg font-bold text-text-dark md:text-xl">
          دسته‌بندی محصولات
        </h2>
        <span aria-hidden="true" className="h-px flex-1 bg-border" />
      </header>
      <ul className="flex snap-x snap-mandatory justify-between gap-3 overflow-x-auto py-2">
        {items.map(category => (
          <CategoryCard key={category.id ?? category.slug ?? category.href} category={category} />
        ))}
      </ul>
    </section>
  );
}
