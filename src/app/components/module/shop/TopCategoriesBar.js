"use client";

import CategoryIcon from "../../template/shop/categories/CategoryIcon";
import {
  getCategoryPath,
  optionLabel,
  sortedCategories,
} from "./shopFilterUtils";

export default function TopCategoriesBar({
  categories = [],
  currentCategory = null,
  filters = {},
  updateFilter,
}) {
  const items = sortedCategories(categories);
  const selectedSlug =
    filters.category ||
    String(filters.categoryPath || "").split("/").filter(Boolean).at(-1);

  if (!items.length) return null;

  return (
    <div
      dir="rtl"
      aria-label="دسته‌بندی‌های مرتبط"
      className="flex min-w-0 items-center gap-2 overflow-x-auto py-1"
    >
      {items.map((category) => {
        const selected = selectedSlug === category.slug;

        return (
          <button
            key={String(category._id || category.slug)}
            type="button"
            aria-pressed={selected}
            onClick={() => {
              const path = getCategoryPath(
                category,
                filters,
                currentCategory
              );

              if (path) updateFilter("categoryPath", path);
            }}
            className={`
              inline-flex items-center gap-2 min-h-10 shrink-0 rounded-full border
              px-3 py-2 text-xs font-medium transition-colors
              focus-visible:outline-2 focus-visible:outline-offset-2
              focus-visible:outline-action
              ${
                selected
                  ? "border-primary bg-fourth text-action"
                  : "border-border bg-white text-text-muted hover:border-primary hover:text-action"
              }
            `}
          >
            <CategoryIcon name={optionLabel(category)} className="size-4" />
            {optionLabel(category)}
          </button>
        );
      })}
    </div>
  );
}