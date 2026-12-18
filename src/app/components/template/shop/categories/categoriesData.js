export const categoriesData = [
  {
    "id": 1,
    "title": "مراقبت و زیبایی مو",
    "slug": "مراقبت-و-زیبایی-مو",
    "icon": "hair",
    "alt": "خرید مراقبت و زیبایی مو"
  },
  {
    "id": 2,
    "title": "آرایشی",
    "slug": "آرایشی",
    "icon": "makeup",
    "alt": "خرید آرایشی"
  },
  {
    "id": 3,
    "title": "اسپری و ادکلن",
    "slug": "اسپری-و-ادکلن",
    "icon": "fragrance",
    "alt": "خرید اسپری و ادکلن"
  },
  {
    "id": 4,
    "title": "لوازم برقی",
    "slug": "لوازم-برقی",
    "icon": "electric",
    "alt": "خرید لوازم برقی"
  },
  {
    "id": 5,
    "title": "بهداشت شخصی و حمام",
    "slug": "بهداشت-شخصی-و-حمام",
    "icon": "bath",
    "alt": "خرید بهداشت شخصی و حمام"
  },
  {
    "id": 6,
    "title": "مراقبت پوست",
    "slug": "مراقبت-پوست",
    "icon": "skincare",
    "alt": "خرید مراقبت پوست"
  },
  {
    "id": 7,
    "title": "بهداشت خانگی",
    "slug": "بهداشت-خانگی",
    "icon": "household",
    "alt": "خرید بهداشت خانگی"
  },
  {
    "id": 8,
    "title": "ناخن",
    "slug": "ناخن",
    "icon": "nails",
    "alt": "خرید ناخن"
  }
].map(category => ({
  ...category,
  href: `/products/category/${category.slug}`,
}));

export function getCategoryHref(category) {
  if (typeof category?.slug === "string" && category.slug.trim()) {
    return `/products/category/${category.slug.trim()}`;
  }
  return typeof category?.href === "string" ? category.href.trim() : "";
}
