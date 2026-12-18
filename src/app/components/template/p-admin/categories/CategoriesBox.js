
"use client";

import {
  ChevronDown,
  ChevronLeft,
  Folder,
  FolderOpen,
  Pencil,
  Trash2,
  Package,
} from "lucide-react";

function matchesSearch(category, query) {
  if (!query) return true;

  const title = String(category?.title || "").toLowerCase();
  const slug = String(category?.slug || "").toLowerCase();

  if (title.includes(query) || slug.includes(query)) {
    return true;
  }

  return (category?.children || []).some((child) =>
    matchesSearch(child, query)
  );
}

export default function CategoriesBox({
  cat,
  level = 0,
  expanded = {},
  toggleExpand,
  onDelete,
  onEdit,
  search = "",
}) {
  const children = Array.isArray(cat?.children) ? cat.children : [];
  const hasChildren = children.length > 0;

  const query = search.trim().toLowerCase();
  const isSearching = Boolean(query);

  const isExpanded = isSearching
    ? true
    : Boolean(expanded[cat._id]);

  if (!matchesSearch(cat, query)) return null;

  const productCount = Number(cat.productCount || 0);

  return (
    <div className="min-w-0">
      <div
        className={[
          "group flex items-center gap-3 rounded-xl border px-3 py-3 transition-colors sm:px-4",
          level > 0
            ? "border-[#e7edf5] bg-[#fbfcfe]"
            : "border-[#ebe9f3] bg-white",
          "hover:border-[#c5d3e8] hover:bg-[#f8f9fb]",
        ].join(" ")}
        style={{
          marginRight: level > 0 ? 12 : 0,
        }}
      >
        <div className="flex shrink-0 items-center">
          {hasChildren ? (
            <button
              type="button"
              onClick={() => toggleExpand(cat._id)}
              disabled={isSearching}
              aria-expanded={isExpanded}
              aria-label={
                isExpanded
                  ? `بستن زیردسته‌های ${cat.title}`
                  : `نمایش زیردسته‌های ${cat.title}`
              }
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#ebe9f3] bg-white text-[#526582] transition-colors hover:border-[#aebfda] hover:bg-[#eceff5] disabled:cursor-default disabled:opacity-70"
            >
              {isExpanded ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          ) : (
            <span className="flex h-8 w-8 items-center justify-center text-[#b1bdd0]">
              <Folder className="h-4 w-4" />
            </span>
          )}
        </div>

        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#ebe9f3] bg-[#eceff5]">
          {cat.thumbnail &&
          cat.thumbnail !== "/images/default-category.png" ? (
            <img
              src={cat.thumbnail}
              alt={cat.title || "تصویر دسته‌بندی"}
              width={48}
              height={48}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          ) : hasChildren ? (
            <FolderOpen className="h-5 w-5 text-[#526b99]" />
          ) : (
            <Folder className="h-5 w-5 text-[#8497b5]" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="min-w-0 break-words text-xs font-bold leading-6 text-[#141414] sm:text-sm">
              {cat.title || "دسته‌بندی بدون عنوان"}
            </h3>

            {hasChildren && (
              <span className="rounded-md bg-[#eceff5] px-2 py-0.5 text-[10px] font-medium text-[#526582]">
                {children.length.toLocaleString("fa-IR")} زیردسته
              </span>
            )}
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-[#6a6663]">
            <span dir="ltr" className="max-w-full break-all">
              /{cat.slug || "—"}
            </span>

            {cat.mainCategory && (
              <span className="rounded-md bg-[#f1f4f9] px-1.5 py-0.5">
                {cat.mainCategory === "onlineshop"
                  ? "فروشگاه آنلاین"
                  : cat.mainCategory === "drugstore"
                    ? "داروخانه"
                    : cat.mainCategory}
              </span>
            )}

            {productCount > 0 && (
              <span className="inline-flex items-center gap-1">
                <Package className="h-3 w-3" />
                {productCount.toLocaleString("fa-IR")} محصول
              </span>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => onEdit(cat)}
            title="ویرایش دسته‌بندی"
            aria-label={`ویرایش ${cat.title}`}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#ebe9f3] bg-white text-[#4263ce] transition-colors hover:border-[#b8c7e0] hover:bg-[#eceff5]"
          >
            <Pencil className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => onDelete(cat._id)}
            title="حذف دسته‌بندی"
            aria-label={`حذف ${cat.title}`}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#f0d5d8] bg-white text-[#c74755] transition-colors hover:bg-[#fff1f2]"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {hasChildren && isExpanded && (
        <div className="mr-4 mt-2 space-y-2 border-r-2 border-[#ebe9f3] pr-3 sm:mr-6 sm:pr-4">
          {children.map((child) => (
            <CategoriesBox
              key={child._id}
              cat={child}
              level={level + 1}
              expanded={expanded}
              toggleExpand={toggleExpand}
              onDelete={onDelete}
              onEdit={onEdit}
              search={search}
            />
          ))}
        </div>
      )}
    </div>
  );
}
