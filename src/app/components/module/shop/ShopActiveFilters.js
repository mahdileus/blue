"use client";

import { FiRotateCcw, FiX } from "react-icons/fi";

import {
  safeArray,
  optionLabel,
  optionValue,
  groupKey,
  hasPrice,
  filterButtonClass,
} from "./shopFilterUtils";

export default function ShopActiveFilters({
  filters = {},
  data = {},
  updateFilter,
  resetFilters,
}) {
  const chips = [];

  function removeArrayValue(key, value) {
    updateFilter(
      key,
      safeArray(filters[key]).filter(
        (item) => String(item) !== String(value)
      )
    );
  }

  function removeNestedValue(type, key, value) {
    const next = { ...(filters[type] || {}) };

    next[key] = safeArray(next[key]).filter(
      (item) => String(item) !== String(value)
    );

    if (!next[key].length) delete next[key];

    updateFilter(type, next);
  }

  safeArray(filters.manufacturers).forEach((value) => {
    const option = safeArray(data.manufacturers).find(
      (item) => optionValue(item) === String(value)
    );

    chips.push({
      key: `brand-${value}`,
      label: `برند: ${optionLabel(option, String(value))}`,
      remove: () => removeArrayValue("manufacturers", value),
    });
  });

  ["variants", "attributes"].forEach((type) => {
    Object.entries(filters[type] || {}).forEach(([key, values]) => {
      const group = safeArray(data[type]).find(
        (item) => groupKey(item) === key
      );

      safeArray(values).forEach((value) => {
        const option = safeArray(group?.values).find(
          (item) => optionValue(item) === String(value)
        );

        chips.push({
          key: `${type}-${key}-${value}`,
          label: `${optionLabel(group, key)}: ${optionLabel(
            option,
            String(value)
          )}`,
          remove: () => removeNestedValue(type, key, value),
        });
      });
    });
  });

  if (filters.inStock) {
    chips.push({
      key: "stock",
      label: "فقط کالاهای موجود",
      remove: () => updateFilter("inStock", false),
    });
  }

  if (filters.hasDiscount) {
    chips.push({
      key: "discount",
      label: "کالاهای تخفیف‌دار",
      remove: () => updateFilter("hasDiscount", false),
    });
  }

  if (filters.search) {
    chips.push({
      key: "search",
      label: `جستجو: ${filters.search}`,
      remove: () => updateFilter("search", ""),
    });
  }

  [
    ["minPrice", "از"],
    ["maxPrice", "تا"],
  ].forEach(([key, title]) => {
    if (!hasPrice(filters[key])) return;

    chips.push({
      key,
      label: `${title} ${Number(filters[key]).toLocaleString("fa-IR")} تومان`,
      remove: () => updateFilter(key, ""),
    });
  });

  if (!chips.length) return null;

  return (
    <div
      dir="rtl"
      className="flex flex-wrap items-center gap-2 border-t border-border pt-4"
    >
      <span className="ml-1 text-xs text-text-muted">
        فیلترهای فعال:
      </span>

      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={chip.remove}
          aria-label={`حذف فیلتر ${chip.label}`}
          title={chip.label}
          className="
            inline-flex min-h-9 max-w-full items-center gap-2
            rounded-md border border-border bg-light-gray
            px-2.5 py-1.5 text-xs text-text-dark
            transition-colors hover:border-primary hover:text-action
            focus-visible:outline-2 focus-visible:outline-offset-2
            focus-visible:outline-action
          "
        >
          <span className="truncate">{chip.label}</span>
          <FiX aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
        </button>
      ))}

      <button
        type="button"
        onClick={resetFilters}
        className={`${filterButtonClass} mr-auto`}
      >
        <FiRotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
        حذف همه
      </button>
    </div>
  );
}