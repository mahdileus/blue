export const number = (value) =>
  new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 0 }).format(
    value || 0,
  );
export const money = (value) => `${number(value)} تومان`;
export const date = (value) =>
  value
    ? new Intl.DateTimeFormat("fa-IR", {
        timeZone: "Asia/Tehran",
        year: "numeric",
        month: "short",
        day: "numeric",
      }).format(new Date(value))
    : "—";
export const labels = {
  online: "آنلاین",
  cod: "پرداخت در محل",
  pending: "در انتظار",
  processing: "در حال پردازش",
  shipped: "ارسال‌شده",
  delivered: "تحویل‌شده",
  cancelled: "لغوشده",
  returned: "مرجوع‌شده",
  unpaid: "پرداخت‌نشده",
  paid: "پرداخت‌شده",
  failed: "ناموفق",
  refunded: "بازپرداخت‌شده",
  saman: "سپ (سامان)",
  sep: "سپ (سامان)",
  zibal: "زیبال",
  zarinpal: "زرین‌پال",
  idpay: "آیدی‌پی",
  manual: "دستی",
  wallet: "کیف پول",
};
export const label = (key) => labels[key] || key || "نامشخص";
export function Card({ title, subtitle, children, className = "" }) {
  return (
    <section className={`dash-card ${className}`}>
      <h2 className="text-sm font-bold text-slate-800">{title}</h2>
      {subtitle && (
        <p className="mt-1 text-xs leading-6 text-slate-500">{subtitle}</p>
      )}
      <div className="mt-5">{children}</div>
    </section>
  );
}
export function Empty({ children = "داده‌ای در این بازه ثبت نشده است." }) {
  return (
    <p className="flex min-h-36 items-center justify-center text-center text-sm text-slate-400">
      {children}
    </p>
  );
}
