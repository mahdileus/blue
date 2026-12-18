export const orderLabels = {
  pending: "در انتظار",
  processing: "در حال پردازش",
  shipped: "ارسال‌شده",
  delivered: "تحویل‌شده",
  cancelled: "لغوشده",
  returned: "مرجوع‌شده",
};
export const paymentLabels = {
  unpaid: "پرداخت‌نشده",
  pending: "در انتظار پرداخت",
  paid: "پرداخت‌شده",
  failed: "ناموفق",
  refunded: "بازپرداخت‌شده",
  cancelled: "لغوشده",
};
export const methodLabels = {
  online: "آنلاین",
  cod: "پرداخت در محل",
  manual: "دستی",
  wallet: "کیف پول",
};
export const gatewayLabels = {
  sep: "سپ (سامان)",
  sadad: "سداد",
  zibal: "زیبال",
  zarinpal: "زرین‌پال (قدیمی)",
  idpay: "آیدی‌پی",
  manual: "دستی",
  wallet: "کیف پول",
  unknown: "ثبت نشده",
};
export const number = (v) =>
  new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 0 }).format(
    Number(v) || 0,
  );
export const date = (v) => {
  if (!v || Number.isNaN(new Date(v).getTime())) return "—";
  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Tehran",
  }).format(new Date(v));
};
export const defaults = {
  search: "",
  scope: "all",
  view: "active",
  orderStatus: "",
  paymentStatus: "",
  paymentMethod: "",
  gateway: "",
  priceType: "",
  from: "",
  to: "",
  minAmount: "",
  maxAmount: "",
  sort: "newest",
  page: "1",
  limit: "20",
};
export function GatewayBadge({ value }) {
  const key = String(value || "")
    .trim()
    .toLowerCase();
  const label =
    key === "saman" || key === "sep"
      ? "سپ (سامان)"
      : gatewayLabels[key] || (key ? `سایر: ${key}` : "ثبت نشده");
  return (
    <span
      className={`om-gateway ${key === "sadad" ? "om-sadad" : key === "saman" || key === "sep" ? "om-sep" : ""}`}
      title="درگاه ذخیره‌شده برای سفارش؛ مستقل از موفقیت پرداخت"
    >
      {label}
    </span>
  );
}
