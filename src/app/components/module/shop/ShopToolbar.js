"use client";

import { FiSliders, FiFilter } from "react-icons/fi";
import TopCategoriesBar from "./TopCategoriesBar";
import { filterButtonClass } from "./shopFilterUtils";

const SORT_OPTIONS = [
  { label: "جدیدترین", value: "newest" },
  { label: "محبوب‌ترین", value: "popular" },
  { label: "ارزان‌ترین", value: "cheapest" },
  { label: "گران‌ترین", value: "expensive" },
];

export default function ShopToolbar({
  filters = {},
  currentSort,
  totalProducts = 0,
  updateFilter,
  mobileFiltersOpen = false,
  setMobileFiltersOpen,
  categories = [],
  currentCategory = null,
}) {
  const activeSort = currentSort || filters.sort || "newest";

  const count = Number(totalProducts);
  const formattedCount = (
    Number.isFinite(count) ? Math.max(0, count) : 0
  ).toLocaleString("fa-IR");

  return (
    <div dir="rtl" className="min-w-0 font-yekan-bakh">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <FiSliders
            aria-hidden="true"
            className="h-4 w-4 text-action"
          />

          <span className="text-sm font-semibold text-text-dark">
            مرتب‌سازی محصولات
          </span>
        </div>

        <div className="flex items-center gap-3">
          <p className="text-xs text-text-muted">
            <span className="font-semibold text-text-dark">
              {formattedCount}
            </span>{" "}
            محصول
          </p>

          <button
            type="button"
            aria-haspopup="dialog"
            aria-expanded={mobileFiltersOpen}
            onClick={() => setMobileFiltersOpen?.(true)}
            className={`${filterButtonClass} lg:hidden`}
          >
            <FiFilter aria-hidden="true" className="h-4 w-4" />
            فیلترها
          </button>
        </div>
      </div>

      <div
        aria-label="ترتیب نمایش محصولات"
        className="mt-4 flex items-center gap-2 overflow-x-auto pb-1"
      >
        {SORT_OPTIONS.map((option) => {
          const selected = activeSort === option.value;

          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={selected}
              onClick={() => updateFilter("sort", option.value)}
              className={`
                min-h-10 shrink-0 rounded-md border
                px-4 py-2 text-xs font-medium transition-colors
                focus-visible:outline-2 focus-visible:outline-offset-2
                focus-visible:outline-action
                ${
                  selected
                    ? "border-action bg-action text-white"
                    : "border-border bg-white text-text-muted hover:border-primary hover:text-action"
                }
              `}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {categories.length > 0 && (
        <div className="mt-4 border-t border-border pt-3">
          <TopCategoriesBar
            categories={categories}
            currentCategory={currentCategory}
            filters={filters}
            updateFilter={updateFilter}
          />
        </div>
      )}
    </div>
  );
}