export const BULK_PRICE_API = {
  LIST: "/api/admin/products/bulk-price",
  SAVE: "/api/admin/products/bulk-price/save",
  OPTIONS: "/api/admin/products/bulk-price/options",
};

export const DEFAULT_FILTERS = {
  search: "",
  category: "",
  manufacturer: "",
  type: "",
  stockStatus: "",
  publishStatus: "",
  status: "",
  sortBy: "updatedAt",
  sortOrder: "desc",
};

export const DEFAULT_PAGINATION = {
  page: 1,
  limit: 50,
  total: 0,
  totalPages: 1,
  hasNextPage: false,
  hasPrevPage: false,
  nextPage: null,
  prevPage: null,
};

export const EDITABLE_FIELDS = [
  "price",
  "discountPercent",
  "partnerPrice",
  "partnerDiscountPercent",
  "stock",
];

export const FIELD_LABELS = {
  price: "قیمت",
  discountPercent: "تخفیف",
  partnerPrice: "قیمت همکار",
  partnerDiscountPercent: "تخفیف همکار",
  stock: "موجودی",
};

export const FIELD_TYPES = {
  price: "price",
  discountPercent: "percent",
  partnerPrice: "price",
  partnerDiscountPercent: "percent",
  stock: "stock",
};
