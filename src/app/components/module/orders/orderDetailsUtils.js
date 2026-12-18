export const orderCardClass =
  "min-w-0 rounded-2xl border border-border bg-white p-4 sm:p-5";

export const orderButtonClass = `
  inline-flex min-h-10 items-center justify-center gap-2
  rounded-2xl border border-border bg-white px-4 py-2
  text-xs font-semibold text-text-dark transition-colors
  hover:border-primary hover:text-action
  focus-visible:outline-2 focus-visible:outline-offset-2
  focus-visible:outline-action
  disabled:cursor-not-allowed disabled:opacity-50
`;

export function numberValue(value, fallback = 0) {
  if (value === null || value === undefined || value === "") {
    return fallback;
  }

  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

export function formatNumber(value) {
  return new Intl.NumberFormat("fa-IR").format(numberValue(value));
}

export function money(value) {
  if (
    value === null ||
    value === undefined ||
    value === "" ||
    !Number.isFinite(Number(value))
  ) {
    return "ثبت نشده";
  }

  return `${formatNumber(value)} تومان`;
}

export function formatDate(value) {
  if (!value) return "ثبت نشده";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "ثبت نشده";

  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Tehran",
  }).format(date);
}

export function normalizeStatus(value) {
  const status = String(value || "").trim().toLowerCase();
  return status === "canceled" ? "cancelled" : status;
}

export function paymentMethodLabel(value) {
  const labels = {
    online: "پرداخت آنلاین",
    cod: "پرداخت در محل",
    cash_on_delivery: "پرداخت در محل",
    card_to_card: "کارت به کارت",
    wallet: "کیف پول",
  };

  return labels[normalizeStatus(value)] || "نامشخص";
}

export function getAddress(address = {}) {
  return {
    name:
      address.recipientName ||
      address.receiverName ||
      address.fullName ||
      "",
    phone:
      address.recipientPhone ||
      address.receiverPhone ||
      address.phone ||
      "",
    province: address.province || "",
    city: address.city || "",
    text:
      address.address ||
      address.addressLine ||
      address.postalAddress ||
      "",
    plaque: address.plaque ?? address.houseNumber ?? "",
    unit: address.unit ?? "",
    postalCode: address.postalCode || "",
  };
}

export function getItem(item = {}) {
  const quantity = Math.max(0, numberValue(item.quantity ?? item.qty));

  const unitPrice =
    item.finalUnitPrice ??
    item.finalPrice ??
    item.unitPrice ??
    item.price ??
    item.productSnapshot?.price ??
    null;

  const variant =
    item.variantName ||
    item.variantSnapshot?.value ||
    item.variantSnapshot?.name ||
    item.variant?.value ||
    item.variant?.name;

  return {
    title:
      item.productSnapshot?.title ||
      item.title ||
      item.productTitle ||
      item.product?.title ||
      "محصول",

    thumbnail:
      item.productSnapshot?.thumbnail ||
      item.thumbnail ||
      "",

    variant:
      typeof variant === "string" || typeof variant === "number"
        ? String(variant)
        : "",

    sku:
      item.variantSnapshot?.sku ||
      item.productSnapshot?.sku ||
      item.sku ||
      "",

    quantity,
    unitPrice,

    discountPercent: numberValue(
      item.discountPercent ?? item.discount?.percent
    ),

    total:
      item.totalPrice ??
      item.lineTotal ??
      (
        unitPrice !== null
          ? numberValue(unitPrice) * quantity
          : null
      ),
  };
}

export function getFinancialRows(pricing = {}, shipping = {}) {
  return [
    { label: "جمع کالاها", value: pricing.subtotal },
    { label: "تخفیف کالاها", value: pricing.itemsDiscount, discount: true },
    { label: "تخفیف کد", value: pricing.couponDiscount, discount: true },
    {
      label: "هزینه ارسال",
      value: pricing.shippingCost ?? shipping.cost,
    },
    { label: "مالیات", value: pricing.tax },
    {
      label: "مبلغ نهایی",
      value:
        pricing.totalPayable ??
        pricing.totalPrice ??
        pricing.totalAmount,
      strong: true,
    },
  ];
}

export function safeTrackingUrl(value) {
  if (typeof value !== "string" || !value.trim()) return "";

  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}