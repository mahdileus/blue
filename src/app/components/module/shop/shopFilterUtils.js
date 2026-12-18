export const filterButtonClass = `
  inline-flex min-h-10 items-center justify-center gap-2
  rounded-2xl border border-border bg-white px-3 py-2
  text-xs font-medium text-text-dark transition-colors
  hover:border-primary hover:text-action
  focus-visible:outline-2 focus-visible:outline-offset-2
  focus-visible:outline-action
  disabled:cursor-not-allowed disabled:opacity-50
`;

export const filterInputClass = `
  min-h-10 w-full rounded-md border border-border
  bg-white px-3 py-2 text-sm text-text-dark
  placeholder:text-text-muted
  focus:border-action focus:outline-none
  focus:ring-2 focus:ring-action/10
`;

export function safeArray(value) {
  return Array.isArray(value) ? value : [];
}

export function optionValue(item) {
  if (item === null || item === undefined) return "";

  if (typeof item !== "object") return String(item);

  return String(
    item.value ??
    item.slug ??
    item._id ??
    item.id ??
    item.name ??
    ""
  );
}

export function optionLabel(item, fallback = "") {
  if (item === null || item === undefined) return fallback;

  if (typeof item !== "object") return String(item);

  return String(
    item.label ??
    item.title ??
    item.name ??
    item.value ??
    fallback
  );
}

export function groupKey(group) {
  return String(
    group?.key ??
    group?.slug ??
    group?.name ??
    group?.title ??
    group?._id ??
    ""
  );
}

export function hasPrice(value) {
  return (
    value !== "" &&
    value !== null &&
    value !== undefined &&
    Number.isFinite(Number(value)) &&
    Number(value) >= 0
  );
}

export function hasActiveFilters(filters = {}) {
  return (
    safeArray(filters.manufacturers).length > 0 ||
    Object.values(filters.attributes || {}).some(
      (values) => safeArray(values).length > 0
    ) ||
    Object.values(filters.variants || {}).some(
      (values) => safeArray(values).length > 0
    ) ||
    Boolean(filters.search) ||
    Boolean(filters.inStock) ||
    Boolean(filters.hasDiscount) ||
    hasPrice(filters.minPrice) ||
    hasPrice(filters.maxPrice)
  );
}

function referenceId(value) {
  if (!value) return "";

  return String(value?._id ?? value?.id ?? value);
}

function pathSegments(value) {
  const source = Array.isArray(value)
    ? value
    : String(value || "").split("/");

  return source.map(String).map((part) => part.trim()).filter(Boolean);
}

export function getCategoryPath(category, filters = {}, currentCategory) {
  const slug = String(category?.slug || "").trim();

  if (!slug) return "";

  const explicitPath =
    category?.canonicalPath || category?.categoryPath;

  if (explicitPath) {
    return pathSegments(explicitPath).join("/");
  }

  const currentPath = pathSegments(filters.categoryPath);
  const currentSlug = String(
    currentCategory?.slug ||
    filters.category ||
    currentPath.at(-1) ||
    ""
  );

  if (slug === currentSlug) {
    return currentPath.length ? currentPath.join("/") : slug;
  }

  const parentId = referenceId(category.parent);
  const currentId = referenceId(currentCategory?._id ?? currentCategory?.id);
  const currentParentId = referenceId(currentCategory?.parent);

  // فرزند مستقیم دسته فعلی
  if (
    parentId &&
    ((currentId && parentId === currentId) || parentId === currentSlug)
  ) {
    const base = currentPath.length
      ? currentPath
      : currentSlug
        ? [currentSlug]
        : [];

    return [...base, slug].join("/");
  }

  // دسته هم‌سطح
  if (
    currentCategory &&
    parentId === currentParentId &&
    currentPath.length
  ) {
    return [...currentPath.slice(0, -1), slug].join("/");
  }

  // مسیر کوتاه؛ صفحه دسته‌بندی فعلی پروژه آن را پشتیبانی می‌کند.
  return slug;
}

export function sortedCategories(categories) {
  return safeArray(categories)
    .filter((item) => item?.slug && item.isActive !== false)
    .slice()
    .sort((a, b) => {
      const aOrder = Number(a.sortOrder) || 0;
      const bOrder = Number(b.sortOrder) || 0;

      return (
        aOrder - bOrder ||
        optionLabel(a).localeCompare(optionLabel(b), "fa")
      );
    });
}