export function toNumber(value, fallback = 0) {
  if ( value === "" || value === null || value === undefined) return fallback;

  const number = Number(value);

  if (!Number.isFinite(number)) return fallback;

  return number;
}
export function calculateFinalPrice(price, discountPercent) {
  const p = toNumber(price, 0);
  const d = toNumber(discountPercent, 0);

  if (p <= 0) return 0;
  if (d <= 0) return p;

  return Math.max(0, Math.round(p - (p * d) / 100));
}

export function calculatePartnerFinalPrice(partnerPrice, partnerDiscountPercent) {
  const p = toNumber(partnerPrice, 0);
  const d = toNumber(partnerDiscountPercent, 0);

  if (p <= 0) return 0;
  if (d <= 0) return p;

  return Math.max(0, Math.round(p - (p * d) / 100));
}


export function formatPrice(value) {
  const number = toNumber(value, 0);

  return number.toLocaleString("fa-IR");
}

export function formatPercent(value) {
  const number = toNumber(value, 0);

  return `${number.toLocaleString("fa-IR")}٪`;
}

export function normalizeEditableValue(field, value) {
  if (value === "" || value === null || value === undefined) return "";

  const number = Number(value);

  if (!Number.isFinite(number)) return "";

  if (field === "stock") return Math.max(0, Math.floor(number));

  if (field === "discountPercent" || field === "partnerDiscountPercent") {
    return Math.min(99, Math.max(0, number));
  }

  return Math.max(0, number);
}

export function getProductDisplayTitle(product) {
  return product?.title || product?.name || "بدون عنوان";
}

export function getProductBrandTitle(product) {
  return (
    product?.manufacturer?.title ||
    product?.manufacturer?.name ||
    product?.brand?.title ||
    product?.brand?.name ||
    "-"
  );
}

export function getProductCategoryTitle(product) {
  return product?.category?.title || product?.category?.name || "-";
}

export function getStockBadge(product) {
  const totalStock = Number(product?.totalStock ?? product?.stock ?? 0);

  if (totalStock > 0) {
    return {
      label: "موجود",
      className: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    };
  }

  return {
    label: "ناموجود",
    className: "bg-rose-50 text-rose-700 ring-rose-200",
  };
}

export function getPublishBadge(product) {
  const status = product?.publishStatus;

  if (status === "published") {
    return {
      label: "منتشر شده",
      className: "bg-blue-50 text-blue-700 ring-blue-200",
    };
  }

  if (status === "archived") {
    return {
      label: "آرشیو",
      className: "bg-slate-100 text-slate-600 ring-slate-200",
    };
  }

  return {
    label: "پیش‌نویس",
    className: "bg-orange-50 text-orange-700 ring-orange-200",
  };
}
