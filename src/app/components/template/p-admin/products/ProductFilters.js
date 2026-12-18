
"use client";

import {
  useRouter,
  useSearchParams,
} from "next/navigation";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Search,
  Filter,
  RotateCcw,
  ChevronDown,
  FolderTree,
  SlidersHorizontal,
} from "lucide-react";

const INPUT_CLASS =
  "h-10 w-full min-w-0 rounded-xl border " +
  "border-[#ebe9f3] bg-[#f8f9fb] " +
  "px-3.5 text-xs text-[#141414] " +
  "outline-none transition-colors " +
  "placeholder:text-[#a0aabd] " +
  "focus:border-[#003cff] " +
  "focus:bg-white focus:ring-2 " +
  "focus:ring-[#003cff]/10";

function getId(value) {
  if (!value) return "";
  return String(value?._id || value);
}

function buildCategoryOptions(categories = []) {
  const byId = new Map(
    categories.map((item) => [
      getId(item._id),
      { ...item, children: [] },
    ])
  );

  const roots = [];

  for (const item of byId.values()) {
    const id = getId(item._id);
    const parentId = getId(item.parent);

    if (
      parentId &&
      parentId !== id &&
      byId.has(parentId)
    ) {
      byId.get(parentId).children.push(item);
    } else {
      roots.push(item);
    }
  }

  const result = [];
  const visited = new Set();

  const walk = (nodes, depth = 0) => {
    for (const node of nodes) {
      const id = getId(node._id);

      if (visited.has(id)) continue;
      visited.add(id);

      result.push({
        ...node,
        depth,
      });

      if (node.children.length) {
        walk(node.children, depth + 1);
      }
    }
  };

  walk(roots);

  // نمایش دسته‌های باقی‌مانده در صورت وجود داده‌های ناقص
  for (const node of byId.values()) {
    if (!visited.has(getId(node._id))) {
      walk([node]);
    }
  }

  return result;
}

function SelectFilter({
  value,
  onChange,
  children,
  label,
}) {
  return (
    <div className="relative min-w-0">
      <select
        aria-label={label}
        value={value}
        onChange={onChange}
        className={`${INPUT_CLASS} appearance-none pl-9`}
      >
        {children}
      </select>

      <ChevronDown
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6a6663]"
        aria-hidden="true"
      />
    </div>
  );
}

export default function ProductFilters({
  categories = [],
  brands = [],
}) {
  const router = useRouter();
  const params = useSearchParams();

  const [search, setSearch] = useState(
    params.get("search") || ""
  );

  const [status, setStatus] = useState(
    params.get("publishStatus") || ""
  );

  const [category, setCategory] = useState(
    params.get("category") || ""
  );

  const [brand, setBrand] = useState(
    params.get("brand") || ""
  );

  const categoryOptions = useMemo(
    () => buildCategoryOptions(categories),
    [categories]
  );

  useEffect(() => {
    setSearch(params.get("search") || "");
    setStatus(params.get("publishStatus") || "");
    setCategory(params.get("category") || "");
    setBrand(params.get("brand") || "");
  }, [params]);

  const submit = (overrides = {}) => {
    const query = new URLSearchParams(
      params.toString()
    );

    const nextValues = {
      search:
        overrides.search !== undefined
          ? overrides.search
          : search,
      status:
        overrides.status !== undefined
          ? overrides.status
          : status,
      category:
        overrides.category !== undefined
          ? overrides.category
          : category,
      brand:
        overrides.brand !== undefined
          ? overrides.brand
          : brand,
    };

    const filters = [
      ["search", String(nextValues.search).trim()],
      ["publishStatus", nextValues.status],
      ["category", nextValues.category],
      ["brand", nextValues.brand],
    ];

    for (const [key, value] of filters) {
      if (value) {
        query.set(key, value);
      } else {
        query.delete(key);
      }
    }

    query.set("page", "1");

    router.push(
      `/p-admin/products?${query.toString()}`
    );
  };

  const clearFilters = () => {
    setSearch("");
    setStatus("");
    setCategory("");
    setBrand("");

    router.push("/p-admin/products");
  };

  const hasActiveFilters = Boolean(
    search || status || category || brand
  );

  return (
    <section
      dir="rtl"
      className="min-w-0 rounded-2xl border border-[#ebe9f3] bg-white p-4 sm:p-5"
    >
      {/* Header */}
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#eceff5] text-[#003CFF]">
            <SlidersHorizontal className="h-4 w-4" />
          </div>

          <div>
            <h2 className="text-xs font-bold text-[#141414]">
              جستجو و فیلتر محصولات
            </h2>

            <p className="mt-0.5 text-[11px] text-[#6a6663]">
              محصولات موردنظر را سریع‌تر پیدا کنید
            </p>
          </div>
        </div>

        <Filter
          className="h-4 w-4 text-[#a0aabd]"
          aria-hidden="true"
        />
      </div>

      {/* Filters */}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-12"
      >
        {/* Search */}
        <div className="relative sm:col-span-2 xl:col-span-4">
          <Search
            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6a6663]"
            aria-hidden="true"
          />

          <input
            type="search"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            placeholder="جستجوی نام یا مشخصات محصول..."
            aria-label="جستجوی محصولات"
            className={`${INPUT_CLASS} pr-10`}
          />
        </div>

        {/* Status */}
        <div className="xl:col-span-2">
          <SelectFilter
            label="وضعیت انتشار"
            value={status}
            onChange={(event) => {
              const value = event.target.value;
              setStatus(value);
              submit({ status: value });
            }}
          >
            <option value="">همه وضعیت‌ها</option>
            <option value="published">
              منتشر شده
            </option>
            <option value="draft">
              پیش‌نویس
            </option>
            <option value="archived">
              آرشیو
            </option>
          </SelectFilter>
        </div>

        {/* Category */}
        <div className="xl:col-span-3">
          <SelectFilter
            label="دسته‌بندی"
            value={category}
            onChange={(event) => {
              const value = event.target.value;
              setCategory(value);
              submit({ category: value });
            }}
          >
            <option value="">همه دسته‌بندی‌ها</option>

            {categoryOptions.map((item) => (
              <option
                key={getId(item._id)}
                value={getId(item._id)}
              >
                {"— ".repeat(
                  Math.min(item.depth, 8)
                )}
                {item.title}
              </option>
            ))}
          </SelectFilter>
        </div>

        {/* Brand */}
        <div className="xl:col-span-3">
          <SelectFilter
            label="برند"
            value={brand}
            onChange={(event) => {
              const value = event.target.value;
              setBrand(value);
              submit({ brand: value });
            }}
          >
            <option value="">همه برندها</option>

            {brands.map((item) => (
              <option
                key={getId(item._id)}
                value={getId(item._id)}
              >
                {item.title}
              </option>
            ))}
          </SelectFilter>
        </div>

        {/* Buttons */}
        <div className="flex flex-wrap items-center gap-2 sm:col-span-2 xl:col-span-12">
          <button
            type="submit"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#141414] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#003CFF]"
          >
            <Search className="h-4 w-4" />
            اعمال فیلتر
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#ebe9f3] bg-white px-4 text-xs font-semibold text-[#5b6e94] transition-colors hover:bg-[#f8f9fb] hover:text-[#c74755]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              حذف فیلترها
            </button>
          )}

          <span className="mr-auto hidden items-center gap-1.5 text-[11px] text-[#6a6663] lg:inline-flex">
            <FolderTree className="h-3.5 w-3.5" />
            {categories.length.toLocaleString("fa-IR")} دسته‌بندی
          </span>
        </div>
      </form>
    </section>
  );
}
