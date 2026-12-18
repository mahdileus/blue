"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FiSearch, FiX } from "react-icons/fi";

import { buildArticlesUrl } from "./articleUtils";

const fieldClass = `
  min-h-11 w-full rounded-sm
  border border-border bg-white px-3
  text-xs text-text-dark
  outline-none transition-colors
  focus:border-action focus:ring-2 focus:ring-action/10
  disabled:cursor-not-allowed disabled:opacity-60
`;

export default function ArticlesArchiveFilters({
  categories = [],
  activeFilters = {},
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [search, setSearch] = useState(activeFilters.search || "");

  useEffect(() => {
    setSearch(activeFilters.search || "");
  }, [activeFilters.search]);

  function updateFilter(key, value) {
    const next = {
      ...activeFilters,
      [key]: value,
    };

    startTransition(() => {
      router.push(buildArticlesUrl(next));
    });
  }

  function resetFilters() {
    setSearch("");

    startTransition(() => {
      router.push("/articles");
    });
  }

  const hasFilters = Boolean(
    activeFilters.search ||
      activeFilters.category ||
      activeFilters.tag ||
      (activeFilters.sort && activeFilters.sort !== "newest")
  );

  return (
    <div
      aria-busy={pending}
      className="rounded-2xl border border-border bg-white p-4 sm:p-5"
    >
      <div className="grid items-end gap-4 md:grid-cols-2 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            if (!pending) updateFilter("search", search.trim());
          }}
        >
          <label
            htmlFor="article-search"
            className="mb-2 block text-xs text-text-muted"
          >
            جستجو در مقالات
          </label>

          <div className="flex gap-2">
            <input
              id="article-search"
              name="search"
              type="search"
              value={search}
              disabled={pending}
              maxLength={200}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="عنوان یا موضوع موردنظر"
              className={`${fieldClass} min-w-0 flex-1`}
            />

            <button
              type="submit"
              disabled={pending}
              aria-label="جستجوی مقاله"
              className="
                grid h-11 w-11 shrink-0 place-items-center
                rounded-full bg-action text-white
                transition-colors hover:bg-text-dark
                focus-visible:outline-2 focus-visible:outline-offset-2
                focus-visible:outline-action
                disabled:opacity-50
              "
            >
              <FiSearch aria-hidden="true" className="h-[18px] w-[18px]" />
            </button>
          </div>
        </form>

        <div>
          <label
            htmlFor="article-category"
            className="mb-2 block text-xs text-text-muted"
          >
            دسته‌بندی
          </label>

          <select
            id="article-category"
            value={activeFilters.category || ""}
            disabled={pending}
            onChange={(event) => updateFilter("category", event.target.value)}
            className={fieldClass}
          >
            <option value="">همه دسته‌بندی‌ها</option>

            {categories.map((category) => (
              <option key={category._id || category.slug} value={category.slug}>
                {category.title}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="article-sort"
            className="mb-2 block text-xs text-text-muted"
          >
            ترتیب نمایش
          </label>

          <select
            id="article-sort"
            value={activeFilters.sort || "newest"}
            disabled={pending}
            onChange={(event) => updateFilter("sort", event.target.value)}
            className={fieldClass}
          >
            <option value="newest">جدیدترین</option>
            <option value="oldest">قدیمی‌ترین</option>
            <option value="reading-asc">کمترین زمان مطالعه</option>
            <option value="reading-desc">بیشترین زمان مطالعه</option>
          </select>
        </div>

        <button
          type="button"
          disabled={pending || !hasFilters}
          onClick={resetFilters}
          className="
            inline-flex min-h-11 items-center justify-center
            gap-1.5 rounded-sm border border-border px-3
            text-xs text-text-muted
            hover:border-action hover:text-action
            focus-visible:outline-2 focus-visible:outline-action
            disabled:cursor-not-allowed disabled:opacity-40
          "
        >
          <FiX aria-hidden="true" className="h-4 w-4" />
          پاک‌کردن
        </button>
      </div>

      {activeFilters.tag && (
        <div className="mt-4 border-t border-border pt-3">
          <button
            type="button"
            disabled={pending}
            onClick={() => updateFilter("tag", "")}
            aria-label={`حذف فیلتر برچسب ${activeFilters.tag}`}
            className="
              inline-flex min-h-9 max-w-full items-center gap-2
              rounded-sm bg-fourth px-3 text-xs text-action
              focus-visible:outline-2 focus-visible:outline-action
            "
          >
            <span className="break-words">#{activeFilters.tag}</span>
            <FiX aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
          </button>
        </div>
      )}

      {pending && (
        <p role="status" className="mt-3 text-xs text-text-muted">
          در حال دریافت مقالات…
        </p>
      )}
    </div>
  );
}