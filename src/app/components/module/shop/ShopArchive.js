"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation";

import ShopToolbar from "./ShopToolbar";
import ShopSidebarFilters from "./ShopSidebarFilters";
import ShopMobileFilters from "./ShopMobileFilters";
import ShopActiveFilters from "./ShopActiveFilters";
import EmptyState from "./EmptyState";
import ProductCard from "../products/ProductCard";

import { hasPrice } from "./shopFilterUtils";

const PAGE_SIZE = 12;

/* -------------------- Helpers -------------------- */

function normalizeId(value) {
  if (value === null || value === undefined) return "";

  if (typeof value === "object") {
    const id = value._id ?? value.id ?? value.slug;

    return id === null || id === undefined
      ? ""
      : String(id);
  }

  return String(value);
}

function toNumber(value, fallback = 0) {
  if (value === null || value === undefined || value === "") {
    return fallback;
  }

  const number = Number(value);

  return Number.isFinite(number) ? number : fallback;
}

function normalizeCount(value) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number) && number >= 0
    ? number
    : null;
}

function splitCsv(value) {
  return [
    ...new Set(
      String(value || "")
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
    ),
  ];
}

function toArray(value) {
  if (Array.isArray(value)) return value;

  if (value === null || value === undefined) return [];

  if (typeof value === "object") {
    return Object.values(value).flat();
  }

  return [value];
}

function normalizePath(value) {
  const source = Array.isArray(value)
    ? value
    : String(value || "").split("/");

  return source
    .map((item) => String(item || "").trim())
    .filter(Boolean)
    .join("/");
}

function normalizePrice(value) {
  return hasPrice(value) ? String(Number(value)) : "";
}

/* -------------------- Filter normalization -------------------- */

function normalizeFilterValue(item, index) {
  if (typeof item === "string" || typeof item === "number") {
    return {
      value: String(item),
      label: String(item),
      count: null,
      selected: false,
    };
  }

  const value =
    item?.value ??
    item?.slug ??
    item?._id ??
    item?.id ??
    item?.name ??
    item?.label ??
    "";

  const label =
    item?.label ??
    item?.title ??
    item?.name ??
    item?.value ??
    item?.slug ??
    `گزینه ${index + 1}`;

  return {
    value: String(value),
    label: String(label),

    count: normalizeCount(
      item?.count ??
      item?.productsCount ??
      item?.total
    ),

    selected: Boolean(item?.selected),
  };
}

function normalizeManufacturers(rawManufacturers = []) {
  return toArray(rawManufacturers)
    .map((item, index) => {
      if (typeof item === "string" || typeof item === "number") {
        return {
          value: String(item),
          label: String(item),
          count: null,
        };
      }

      const value =
        item?._id ??
        item?.id ??
        item?.slug ??
        item?.value ??
        item?.name ??
        "";

      const label =
        item?.name ??
        item?.title ??
        item?.label ??
        item?.slug ??
        item?.value ??
        `برند ${index + 1}`;

      return {
        value: String(value),
        label: String(label),

        count: normalizeCount(
          item?.count ??
          item?.productsCount ??
          item?.total
        ),
      };
    })
    .filter((item) => item.value && item.label);
}

function normalizeOptionGroups(rawGroups = [], fallbackLabel) {
  if (!rawGroups) return [];

  if (!Array.isArray(rawGroups) && typeof rawGroups === "object") {
    return Object.entries(rawGroups)
      .map(([key, rawValues], index) => ({
        title: key || `${fallbackLabel} ${index + 1}`,
        key,
        slug: key,

        values: toArray(rawValues)
          .map(normalizeFilterValue)
          .filter((item) => item.value !== ""),
      }))
      .filter((group) => group.values.length > 0);
  }

  return toArray(rawGroups)
    .map((group, index) => {
      const title =
        group?.title ??
        group?.name ??
        group?.label ??
        group?.attributeName ??
        group?.variantName ??
        `${fallbackLabel} ${index + 1}`;

      const key =
        group?.key ??
        group?.slug ??
        group?.attributeKey ??
        group?.variantKey ??
        group?.name ??
        title;

      const rawValues =
        group?.values ??
        group?.options ??
        group?.items ??
        group?.children ??
        [];

      return {
        title: String(title),
        key: String(key),
        slug: String(group?.slug ?? key),

        values: toArray(rawValues)
          .map(normalizeFilterValue)
          .filter((item) => item.value !== ""),
      };
    })
    .filter((group) => group.values.length > 0);
}

function normalizeCategoryFilters(
  rawCategories = [],
  selectedCategoryValue = ""
) {
  const categories = toArray(rawCategories)
    .filter((item) => item && item.isActive !== false)
    .map((item, index) => ({
      _id: normalizeId(item._id ?? item.id),
      slug: String(item.slug || ""),

      title: String(
        item.title ||
        item.name ||
        item.label ||
        `دسته ${index + 1}`
      ),

      parent: normalizeId(item.parent),
      level: toNumber(item.level),
      sortOrder: toNumber(item.sortOrder ?? item.order),

      count: normalizeCount(
        item.count ??
        item.productsCount ??
        item.total
      ),

      isActive: item.isActive,

      // حفظ مسیر کامل برای نوار دسته‌ها و سایدبار
      canonicalPath: item.canonicalPath,
      categoryPath: item.categoryPath,
    }));

  const sortCategories = (items) =>
    [...items].sort(
      (a, b) =>
        a.sortOrder - b.sortOrder ||
        a.title.localeCompare(b.title, "fa")
    );

  const selectedValue = String(selectedCategoryValue || "");

  const selected = categories.find(
    (item) =>
      item.slug === selectedValue ||
      item._id === selectedValue
  );

  if (!selected) {
    return {
      currentCategory: null,
      categories: sortCategories(categories),
    };
  }

  const children = categories.filter(
    (item) =>
      (selected._id && item.parent === selected._id) ||
      item.parent === selected.slug
  );

  if (children.length) {
    return {
      currentCategory: selected,
      categories: sortCategories(children),
    };
  }

  const siblings = categories.filter(
    (item) => item.parent === selected.parent
  );

  return {
    currentCategory: selected,
    categories: sortCategories(
      siblings.length ? siblings : [selected]
    ),
  };
}

function normalizeFiltersPayload(
  rawFilters = {},
  selectedCategoryValue = ""
) {
  const rawCategories =
    rawFilters?.categories ??
    rawFilters?.categoryFilters ??
    rawFilters?.relatedCategories ??
    rawFilters?.childrenCategories ??
    [];

  const rawManufacturers =
    rawFilters?.manufacturers ??
    rawFilters?.manufacturer ??
    rawFilters?.brands ??
    rawFilters?.brand ??
    [];

  const rawAttributes =
    rawFilters?.attributes ??
    rawFilters?.attributeFilters ??
    rawFilters?.specifications ??
    rawFilters?.specs ??
    [];

  const rawVariants =
    rawFilters?.variants ??
    rawFilters?.variantFilters ??
    rawFilters?.variationFilters ??
    rawFilters?.variations ??
    [];

  const categoryData = normalizeCategoryFilters(
    rawCategories,
    selectedCategoryValue
  );

  return {
    currentCategory: categoryData.currentCategory,
    categories: categoryData.categories,

    manufacturers: normalizeManufacturers(rawManufacturers),

    attributes: normalizeOptionGroups(
      rawAttributes,
      "ویژگی"
    ),

    variants: normalizeOptionGroups(
      rawVariants,
      "تنوع"
    ),
  };
}

/* -------------------- Product normalization -------------------- */

function normalizeProduct(product) {
  const price = toNumber(product.price);
  const finalPrice = toNumber(product.finalPrice, price);

  return {
    ...product,

    _id: normalizeId(product._id ?? product.id),

    price,
    finalPrice,
    discount: toNumber(product.discount),

    images: Array.isArray(product.images)
      ? product.images
      : [],

    variants: Array.isArray(product.variants)
      ? product.variants
      : [],
  };
}

function normalizeProducts(products = []) {
  if (!Array.isArray(products)) return [];

  return products
    .filter(
      (product) =>
        product &&
        typeof product === "object"
    )
    .map(normalizeProduct);
}

function mergeProducts(previous, incoming) {
  const result = [...previous];

  const seen = new Set(
    previous
      .map((product) => product._id || product.slug)
      .filter(Boolean)
  );

  incoming.forEach((product) => {
    const key = product._id || product.slug;

    if (!key || !seen.has(key)) {
      result.push(product);

      if (key) seen.add(key);
    }
  });

  return result;
}

/* -------------------- Query helpers -------------------- */

function readObjectFilters(params, prefix) {
  const result = Object.create(null);
  const bracketPrefix = `${prefix}[`;
  const underscorePrefix = `${prefix}_`;

  for (const [key, rawValue] of params.entries()) {
    let filterKey = "";

    if (
      key.startsWith(bracketPrefix) &&
      key.endsWith("]")
    ) {
      filterKey = key.slice(bracketPrefix.length, -1);
    } else if (key.startsWith(underscorePrefix)) {
      filterKey = key.slice(underscorePrefix.length);
    }

    if (!filterKey) continue;

    const values = splitCsv(rawValue);

    if (values.length) {
      result[filterKey] = [
        ...new Set([
          ...(result[filterKey] || []),
          ...values,
        ]),
      ];
    }
  }

  return result;
}

function createQueryString(
  filters,
  page,
  includeLimit = true
) {
  const params = new URLSearchParams();

  if (filters.category) {
    params.set("category", filters.category);
  }

  if (filters.categoryPath) {
    params.set("categoryPath", filters.categoryPath);
  }

  if (filters.search) {
    params.set("q", filters.search);
  }

  if (filters.sort) {
    params.set("sort", filters.sort);
  }

  if (filters.inStock) {
    params.set("inStock", "true");
  }

  if (filters.hasDiscount) {
    params.set("hasDiscount", "true");
  }

  if (hasPrice(filters.minPrice)) {
    params.set("minPrice", String(filters.minPrice));
  }

  if (hasPrice(filters.maxPrice)) {
    params.set("maxPrice", String(filters.maxPrice));
  }

  if (Array.isArray(filters.manufacturers)) {
    if (filters.manufacturers.length) {
      params.set(
        "manufacturers",
        filters.manufacturers.join(",")
      );
    }
  }

  ["attributes", "variants"].forEach((type) => {
    const prefix = type === "attributes" ? "attr" : "variant";

    Object.entries(filters[type] || {})
      .sort(([a], [b]) => a.localeCompare(b))
      .forEach(([key, values]) => {
        if (Array.isArray(values) && values.length) {
          params.set(
            `${prefix}[${key}]`,
            values.join(",")
          );
        }
      });
  });

  if (page) {
    params.set("page", String(page));
  }

  if (includeLimit) {
    params.set("limit", String(PAGE_SIZE));
  }

  return params.toString();
}

async function readResponse(response, fallbackMessage) {
  if (!response.ok) {
    throw new Error(fallbackMessage);
  }

  const data = await response.json();

  if (!data || typeof data !== "object") {
    throw new Error("پاسخ سرور معتبر نیست.");
  }

  if (data.success === false) {
    throw new Error(
      typeof data.message === "string"
        ? data.message
        : fallbackMessage
    );
  }

  return data;
}

/* -------------------- Component -------------------- */

export default function ShopArchive({
  initialCategorySlug = "",
  initialCategoryPath = [],
  initialProducts = [],
  initialCategories = [],
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const searchParamsString = searchParams.toString();

  const routeCategoryPathString =
    normalizePath(initialCategoryPath);

  const routeCategory =
    initialCategorySlug ||
    routeCategoryPathString
      .split("/")
      .filter(Boolean)
      .at(-1) ||
    "";

  // منبع فیلترها URL است؛ بازگشت مرورگر نیز همان وضعیت را بازیابی می‌کند.
  const currentFilters = useMemo(() => {
    const params = new URLSearchParams(searchParamsString);

    const queryCategory = params.get("category") || "";
    const queryPath = params.get("categoryPath") || "";

    const categoryPath =
      queryPath ||
      (
        queryCategory && queryCategory !== routeCategory
          ? ""
          : routeCategoryPathString
      );

    const category =
      queryCategory ||
      categoryPath.split("/").filter(Boolean).at(-1) ||
      routeCategory;

    return {
      category,
      categoryPath,

      manufacturers: splitCsv(
        params.get("manufacturers") ||
        params.get("manufacturer")
      ),

      search:
        params.get("search") ||
        params.get("q") ||
        "",

      sort: params.get("sort") || "newest",

      minPrice: normalizePrice(params.get("minPrice")),
      maxPrice: normalizePrice(params.get("maxPrice")),

      inStock: params.get("inStock") === "true",
      hasDiscount: params.get("hasDiscount") === "true",

      attributes: readObjectFilters(params, "attr"),
      variants: readObjectFilters(params, "variant"),
    };
  }, [
    searchParamsString,
    routeCategory,
    routeCategoryPathString,
  ]);

  const baseQueryString = useMemo(
    () => createQueryString(currentFilters, undefined, false),
    [currentFilters]
  );

  const [products, setProducts] = useState(() =>
    normalizeProducts(initialProducts)
  );

  const [filtersData, setFiltersData] = useState(() => ({
    ...normalizeCategoryFilters(
      initialCategories,
      routeCategory
    ),
    manufacturers: [],
    attributes: [],
    variants: [],
  }));

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [hasMore, setHasMore] = useState(false);

  const [totalProducts, setTotalProducts] = useState(
    Array.isArray(initialProducts)
      ? initialProducts.length
      : 0
  );

  const [error, setError] = useState("");
  const [filtersError, setFiltersError] = useState("");

  // مشخص می‌کند محصولات فعلی متعلق به کدام فیلترها هستند.
  const [loadedQuery, setLoadedQuery] = useState(null);

  const pageRef = useRef(1);
  const abortRef = useRef(null);
  const loadMoreRef = useRef(null);

  /* -------------------- Change filters -------------------- */

  const updateFilter = useCallback(
    (key, value) => {
      const next = { ...currentFilters };

      if (key === "priceRange") {
        next.minPrice = normalizePrice(value?.minPrice);
        next.maxPrice = normalizePrice(value?.maxPrice);

        if (
          hasPrice(next.minPrice) &&
          hasPrice(next.maxPrice) &&
          Number(next.minPrice) > Number(next.maxPrice)
        ) {
          [next.minPrice, next.maxPrice] = [
            next.maxPrice,
            next.minPrice,
          ];
        }
      } else if (key === "categoryPath") {
        const path = normalizePath(value);

        next.categoryPath = path;
        next.category =
          path.split("/").filter(Boolean).at(-1) || "";

        next.manufacturers = [];
        next.attributes = {};
        next.variants = {};

        const encodedPath = path
          .split("/")
          .filter(Boolean)
          .map((segment) => encodeURIComponent(segment))
          .join("/");

        const destination = encodedPath
          ? `/products/category/${encodedPath}`
          : "/products";

        const query = createQueryString(
          {
            ...next,
            category: "",
            categoryPath: "",
          },
          undefined,
          false
        );

        setMobileFiltersOpen(false);

        router.push(
          query ? `${destination}?${query}` : destination,
          { scroll: true }
        );

        return;
      } else if (key === "category") {
        next.category = value || routeCategory || "";

        if (next.category !== currentFilters.category) {
          next.categoryPath = "";
          next.manufacturers = [];
          next.attributes = {};
          next.variants = {};
        }
      } else if (key === "minPrice" || key === "maxPrice") {
        next[key] = normalizePrice(value);
      } else {
        next[key] = value;
      }

      const query = createQueryString(next, undefined, false);

      router.replace(
        query ? `${pathname}?${query}` : pathname,
        { scroll: false }
      );
    },
    [currentFilters, pathname, routeCategory, router]
  );

  const resetFilters = useCallback(() => {
    router.replace(pathname, { scroll: false });
  }, [pathname, router]);

  /* -------------------- Fetch products -------------------- */

  const fetchData = useCallback(
    async ({ append = false, page = 1 } = {}) => {
      // درخواست بارگذاری بیشتر نباید درخواست در حال اجرا را قطع کند.
      if (append && abortRef.current) return;

      abortRef.current?.abort();

      const controller = new AbortController();
      abortRef.current = controller;

      setError("");

      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
        setLoadingMore(false);
        setFiltersError("");
      }

      const isCurrentRequest = () =>
        !controller.signal.aborted &&
        abortRef.current === controller;

      try {
        const productParams = new URLSearchParams(
          baseQueryString
        );

        productParams.set("page", String(page));
        productParams.set("limit", String(PAGE_SIZE));

        const productsRequest = fetch(
          `/api/products?${productParams.toString()}`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        ).then((response) =>
          readResponse(
            response,
            "دریافت محصولات ناموفق بود. دوباره تلاش کنید."
          )
        );

        // فیلترها برای صفحات بعدی دوباره دریافت نمی‌شوند.
        const filtersRequest = append
          ? Promise.resolve(null)
          : fetch(
              `/api/products/filters?${baseQueryString}`,
              {
                cache: "no-store",
                signal: controller.signal,
              }
            ).then((response) =>
              readResponse(
                response,
                "دریافت فیلترها ناموفق بود."
              )
            );

        const [productsResult, filtersResult] =
          await Promise.allSettled([
            productsRequest,
            filtersRequest,
          ]);

        if (!isCurrentRequest()) return;

        if (!append) {
          if (filtersResult.status === "fulfilled") {
            const payload = filtersResult.value;

            setFiltersData(
              normalizeFiltersPayload(
                payload?.filters ?? payload?.data ?? {},
                currentFilters.category
              )
            );
          } else {
            setFiltersError(
              "فیلترها دریافت نشدند؛ برای دریافت دوباره تلاش کنید."
            );
          }
        }

        if (productsResult.status === "rejected") {
          throw productsResult.reason;
        }

        const payload = productsResult.value;

        // مطابق ساختار API فعلی: data آرایه محصولات است.
        if (!Array.isArray(payload?.data)) {
          throw new Error("ساختار پاسخ محصولات معتبر نیست.");
        }

        const nextProducts = normalizeProducts(payload.data);

        const total = normalizeCount(
          payload?.pagination?.total
        );

        if (total === null) {
          throw new Error("تعداد کل محصولات در پاسخ سرور معتبر نیست.");
        }

        setProducts((previous) =>
          append
            ? mergeProducts(previous, nextProducts)
            : nextProducts
        );

        setTotalProducts(total);

        setHasMore(
          nextProducts.length > 0 &&
          page * PAGE_SIZE < total
        );

        pageRef.current = page;
        setLoadedQuery(baseQueryString);
      } catch (requestError) {
        if (!isCurrentRequest()) return;

        setError(
          requestError?.message ||
          "ارتباط با سرور برقرار نشد."
        );
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;

          if (!controller.signal.aborted) {
            setLoading(false);
            setLoadingMore(false);
          }
        }
      }
    },
    [baseQueryString, currentFilters.category]
  );

  useEffect(() => {
    pageRef.current = 1;

    fetchData({
      append: false,
      page: 1,
    });

    return () => {
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, [fetchData]);

  const queryMatches = loadedQuery === baseQueryString;

  const showLoading =
    loading || (!queryMatches && !error);

  /* -------------------- Infinite loading -------------------- */

  useEffect(() => {
    const target = loadMoreRef.current;

    if (
      !target ||
      !queryMatches ||
      loading ||
      loadingMore ||
      !hasMore ||
      error ||
      typeof IntersectionObserver === "undefined"
    ) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (
          entries[0]?.isIntersecting &&
          !abortRef.current
        ) {
          fetchData({
            append: true,
            page: pageRef.current + 1,
          });
        }
      },
      { rootMargin: "250px" }
    );

    observer.observe(target);

    return () => observer.disconnect();
  }, [
    queryMatches,
    loading,
    loadingMore,
    hasMore,
    error,
    fetchData,
    products.length,
  ]);

  function retryRequest() {
    const retryNextPage =
      queryMatches && products.length > 0;

    fetchData({
      append: retryNextPage,
      page: retryNextPage ? pageRef.current + 1 : 1,
    });
  }

  /* -------------------- Render -------------------- */

  return (
    <section
      dir="rtl"
      aria-label="محصولات و فیلترهای فروشگاه"
      className="
        container min-w-0 py-6
        font-yekan-bakh text-text lg:py-8
      "
    >
      <div className="min-w-0 rounded-2xl border border-border bg-white p-3 sm:p-4">
        <ShopToolbar
          filters={currentFilters}
          currentSort={currentFilters.sort}
          totalProducts={totalProducts}
          updateFilter={updateFilter}
          mobileFiltersOpen={mobileFiltersOpen}
          setMobileFiltersOpen={setMobileFiltersOpen}
          categories={filtersData.categories}
          currentCategory={filtersData.currentCategory}
        />

        <div className="mt-4">
          <ShopActiveFilters
            filters={currentFilters}
            data={filtersData}
            updateFilter={updateFilter}
            resetFilters={resetFilters}
          />
        </div>
      </div>

      {filtersError && (
        <div
          role="alert"
          className="
            mt-4 flex flex-wrap items-center justify-between gap-3
            rounded-2xl border border-border bg-white
            px-4 py-3 text-xs leading-6 text-text-muted
          "
        >
          <p>{filtersError}</p>

          <button
            type="button"
            disabled={loading || loadingMore}
            onClick={() =>
              fetchData({ append: false, page: 1 })
            }
            className="
              min-h-9 rounded-md px-3 font-semibold text-action
              hover:bg-fourth
              focus-visible:outline-2
              focus-visible:outline-offset-2
              focus-visible:outline-action
              disabled:opacity-50
            "
          >
            تلاش مجدد
          </button>
        </div>
      )}

      <div
        className="
          mt-5 grid min-w-0 grid-cols-1 items-start gap-5
          lg:grid-cols-[260px_minmax(0,1fr)]
          xl:grid-cols-[280px_minmax(0,1fr)]
        "
      >
        <aside
          aria-label="فیلتر محصولات"
          className="hidden min-w-0 lg:sticky lg:top-24 lg:block"
        >
          <div
            className="
              max-h-[calc(100vh-7rem)] overflow-y-auto
              rounded-2xl border border-border bg-white
            "
          >
            <ShopSidebarFilters
              data={filtersData}
              filters={currentFilters}
              updateFilter={updateFilter}
              resetFilters={resetFilters}
            />
          </div>
        </aside>

        <div
          className="min-w-0"
          aria-busy={showLoading || loadingMore}
        >
          <ShopMobileFilters
            open={mobileFiltersOpen}
            onClose={() => setMobileFiltersOpen(false)}
            data={filtersData}
            filters={currentFilters}
            updateFilter={updateFilter}
            resetFilters={resetFilters}
          />

          {showLoading ? (
            <>
              <p role="status" className="sr-only">
                در حال دریافت محصولات
              </p>

              <div
                aria-hidden="true"
                className="
                  grid grid-cols-2 gap-3
                  md:grid-cols-3 lg:grid-cols-2
                  xl:grid-cols-3 2xl:grid-cols-4
                "
              >
                {Array.from({ length: 8 }).map((_, index) => (
                  <div
                    key={index}
                    className="
                      rounded-md border border-border
                      bg-white p-3 motion-safe:animate-pulse
                    "
                  >
                    <div className="aspect-square rounded bg-light-gray" />

                    <div className="mt-4 h-3 rounded bg-light-gray" />
                    <div className="mt-2 h-3 w-2/3 rounded bg-light-gray" />

                    <div className="mt-6 flex justify-between border-t border-border pt-4">
                      <div className="h-4 w-20 rounded bg-light-gray" />
                      <div className="h-8 w-8 rounded bg-light-gray" />
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              {error && (
                <div
                  role="alert"
                  className="
                    mb-4 rounded-md border border-rose-200
                    bg-rose-50 px-4 py-4
                  "
                >
                  <p className="text-sm leading-7 text-rose-700">
                    {error}
                  </p>

                  <button
                    type="button"
                    onClick={retryRequest}
                    disabled={loadingMore}
                    className="
                      mt-3 min-h-10 rounded-md
                      border border-rose-200 bg-white
                      px-4 py-2 text-xs font-semibold text-rose-700
                      hover:bg-rose-50
                      focus-visible:outline-2
                      focus-visible:outline-offset-2
                      focus-visible:outline-rose-600
                      disabled:opacity-50
                    "
                  >
                    تلاش مجدد
                  </button>
                </div>
              )}

              {queryMatches && products.length > 0 ? (
                <>
                  <div
                    className="
                      grid grid-cols-2 gap-3
                      md:grid-cols-3 lg:grid-cols-2
                      xl:grid-cols-3 2xl:grid-cols-4
                    "
                  >
                    {products.map((product, index) => (
                      <ProductCard
                        key={
                          product._id ||
                          product.slug ||
                          `product-${index}`
                        }
                        product={product}
                      />
                    ))}
                  </div>

                  <div
                    ref={loadMoreRef}
                    className="flex min-h-24 items-center justify-center py-6"
                  >
                    {loadingMore ? (
                      <p
                        role="status"
                        className="text-sm leading-7 text-text-muted"
                      >
                        در حال دریافت محصولات بیشتر…
                      </p>
                    ) : error ? null : hasMore ? (
                      <button
                        type="button"
                        onClick={() => {
                          fetchData({
                            append: true,
                            page: pageRef.current + 1,
                          });
                        }}
                        className="
                          min-h-11 rounded-md
                          border border-border bg-white
                          px-5 py-2 text-xs font-semibold text-text-dark
                          transition-colors
                          hover:border-primary hover:text-action
                          focus-visible:outline-2
                          focus-visible:outline-offset-2
                          focus-visible:outline-action
                        "
                      >
                        نمایش محصولات بیشتر
                      </button>
                    ) : (
                      <p className="text-xs leading-7 text-text-muted">
                        همه محصولات نمایش داده شدند
                      </p>
                    )}
                  </div>
                </>
              ) : !error && queryMatches ? (
                <div className="rounded-md border border-dashed border-border bg-white">
                  <EmptyState onReset={resetFilters} />
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>
    </section>
  );
}