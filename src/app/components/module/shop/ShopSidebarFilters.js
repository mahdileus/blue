"use client";

import { useId, useState } from "react";
import {
  FiChevronDown,
  FiChevronLeft,
  FiGrid,
  FiLayers,
  FiTag,
  FiFilter,
  FiSearch,
  FiRotateCcw,
} from "react-icons/fi";

import PriceRangeFilter from "./PriceRangeFilter";

import {
  safeArray,
  optionLabel,
  optionValue,
  groupKey,
  hasActiveFilters,
  sortedCategories,
  getCategoryPath,
  filterInputClass,
} from "./shopFilterUtils";

function Section({ title, icon: Icon, children }) {
  const [open, setOpen] = useState(true);
  const id = useId();

  return (
    <section className="border-b border-border p-4 last:border-b-0">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((previous) => !previous)}
          className="
            flex min-h-9 w-full items-center justify-between gap-3
            rounded-sm text-right
            focus-visible:outline-2 focus-visible:outline-offset-2
            focus-visible:outline-action
          "
        >
          <span className="flex items-center gap-2 text-sm font-semibold text-text-dark">
            <Icon aria-hidden="true" className="h-4 w-4 text-action" />
            {title}
          </span>

          <FiChevronDown
            aria-hidden="true"
            className={`h-4 w-4 text-text-muted transition-transform ${
              open ? "rotate-180" : ""
            }`}
          />
        </button>
      </h3>

      <div id={id} hidden={!open} className="pt-3">
        {children}
      </div>
    </section>
  );
}

function CheckboxRow({ label, checked, count, onChange }) {
  const numericCount = Number(count);

  return (
    <label
      className="
        flex min-h-10 cursor-pointer items-center gap-2.5
        rounded-md px-2 py-2 transition-colors hover:bg-light-gray
      "
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="
          h-4 w-4 shrink-0 cursor-pointer accent-action
          focus-visible:outline-2 focus-visible:outline-offset-2
          focus-visible:outline-action
        "
      />

      <span className="min-w-0 flex-1 break-words text-xs leading-6 text-text">
        {label}
      </span>

      {count !== null &&
        count !== undefined &&
        count !== "" &&
        Number.isFinite(numericCount) &&
        numericCount >= 0 && (
          <span className="shrink-0 text-[11px] text-text-muted">
            {numericCount.toLocaleString("fa-IR")}
          </span>
        )}
    </label>
  );
}

export default function ShopSidebarFilters({
  data = {},
  filters = {},
  updateFilter,
  resetFilters,
}) {
  const [brandSearch, setBrandSearch] = useState("");

  const {
    currentCategory = null,
    categories = [],
    manufacturers = [],
    attributes = [],
    variants = [],
  } = data || {};

  const categoryList = sortedCategories(categories);
  const brandList = safeArray(manufacturers).filter((item) =>
    optionLabel(item)
      .toLocaleLowerCase("fa")
      .includes(brandSearch.trim().toLocaleLowerCase("fa"))
  );

  function toggleBrand(value) {
    const selected = safeArray(filters.manufacturers).map(String);

    updateFilter(
      "manufacturers",
      selected.includes(value)
        ? selected.filter((item) => item !== value)
        : [...selected, value]
    );
  }

  function toggleNested(type, key, value) {
    const next = { ...(filters[type] || {}) };
    const selected = safeArray(next[key]).map(String);

    const values = selected.includes(value)
      ? selected.filter((item) => item !== value)
      : [...selected, value];

    if (values.length) next[key] = values;
    else delete next[key];

    updateFilter(type, next);
  }

  function renderGroups(type, groups) {
    return safeArray(groups).map((group) => {
      const key = groupKey(group);
      if (!key) return null;

      return (
        <fieldset key={key} className="min-w-0">
          <legend className="mb-1 text-xs font-semibold text-text-dark">
            {optionLabel(group)}
          </legend>

          {safeArray(group.values).map((item) => {
            const value = optionValue(item);
            if (!value) return null;

            return (
              <CheckboxRow
                key={value}
                label={optionLabel(item)}
                count={item?.count}
                checked={safeArray(filters[type]?.[key])
                  .map(String)
                  .includes(value)}
                onChange={() => toggleNested(type, key, value)}
              />
            );
          })}
        </fieldset>
      );
    });
  }

  return (
    <div dir="rtl" className="min-w-0 bg-white font-yekan-bakh">
      <div className="border-b border-border p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-text-dark">
            فیلتر محصولات
          </h2>

          {hasActiveFilters(filters) && (
            <button
              type="button"
              onClick={() => {
                setBrandSearch("");
                resetFilters();
              }}
              className="
                inline-flex min-h-9 items-center gap-1.5 rounded-sm
                text-xs text-action hover:underline
                focus-visible:outline-2 focus-visible:outline-offset-2
                focus-visible:outline-action
              "
            >
              <FiRotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
              حذف همه
            </button>
          )}
        </div>

        {currentCategory && (
          <p className="mt-3 rounded-md bg-light-gray px-3 py-2 text-xs leading-6 text-text-muted">
            دسته فعلی:{" "}
            <span className="font-semibold text-text-dark">
              {optionLabel(currentCategory)}
            </span>
          </p>
        )}
      </div>

      {categoryList.length > 0 && (
        <Section title="دسته‌بندی‌ها" icon={FiGrid}>
          <div className="space-y-1">
            {categoryList.map((category) => (
              <button
                key={String(category._id || category.slug)}
                type="button"
                onClick={() => {
                  const path = getCategoryPath(
                    category,
                    filters,
                    currentCategory
                  );

                  if (path) updateFilter("categoryPath", path);
                }}
                className="
                  flex min-h-10 w-full items-center justify-between
                  gap-2 rounded-md px-2 py-2 text-right
                  text-xs leading-6 text-text transition-colors
                  hover:bg-light-gray hover:text-action
                  focus-visible:outline-2 focus-visible:outline-offset-2
                  focus-visible:outline-action
                "
              >
                <span>{optionLabel(category)}</span>
                <FiChevronLeft
                  aria-hidden="true"
                  className="h-3.5 w-3.5 shrink-0"
                />
              </button>
            ))}
          </div>
        </Section>
      )}

      {safeArray(manufacturers).length > 0 && (
        <Section title="برند" icon={FiTag}>
          <div className="relative mb-3">
            <FiSearch
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
            />

            <input
              type="search"
              value={brandSearch}
              onChange={(event) => setBrandSearch(event.target.value)}
              aria-label="جستجو در برندها"
              placeholder="جستجوی برند"
              className={`${filterInputClass} pr-9`}
            />
          </div>

          <div className="max-h-60 overflow-y-auto">
            {brandList.length ? (
              brandList.map((brand) => {
                const value = optionValue(brand);
                if (!value) return null;

                return (
                  <CheckboxRow
                    key={value}
                    label={optionLabel(brand)}
                    count={brand?.count}
                    checked={safeArray(filters.manufacturers)
                      .map(String)
                      .includes(value)}
                    onChange={() => toggleBrand(value)}
                  />
                );
              })
            ) : (
              <p className="py-3 text-xs leading-6 text-text-muted">
                برندی با این نام پیدا نشد.
              </p>
            )}
          </div>
        </Section>
      )}

      <div className="border-b border-border">
        <PriceRangeFilter
          minPrice={filters.minPrice}
          maxPrice={filters.maxPrice}
          updateFilter={updateFilter}
        />
      </div>

      {safeArray(variants).length > 0 && (
        <Section title="تنوع محصول" icon={FiLayers}>
          <div className="space-y-4">
            {renderGroups("variants", variants)}
          </div>
        </Section>
      )}

      {safeArray(attributes).length > 0 && (
        <Section title="ویژگی‌ها" icon={FiLayers}>
          <div className="space-y-4">
            {renderGroups("attributes", attributes)}
          </div>
        </Section>
      )}

      <Section title="وضعیت کالا" icon={FiFilter}>
        <CheckboxRow
          label="فقط کالاهای موجود"
          checked={Boolean(filters.inStock)}
          onChange={(event) => updateFilter("inStock", event.target.checked)}
        />

        <CheckboxRow
          label="فقط کالاهای تخفیف‌دار"
          checked={Boolean(filters.hasDiscount)}
          onChange={(event) =>
            updateFilter("hasDiscount", event.target.checked)
          }
        />
      </Section>
    </div>
  );
}