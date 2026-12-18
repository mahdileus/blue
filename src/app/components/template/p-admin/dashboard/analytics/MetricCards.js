import { number } from "./Display";
import { growth } from "@/utils/dashboardPeriods";
function Change({ current, previous }) {
  const value = growth(current, previous);
  return (
    <p
      className={`text-xs ${value === null || value === 0 ? "text-slate-500" : value > 0 ? "text-emerald-700" : "text-rose-600"}`}
    >
      {value === null
        ? "مقدار دوره قبل صفر بوده"
        : `${value > 0 ? "↑ " : value < 0 ? "↓ " : ""}${number(Math.abs(value || 0))}٪ نسبت به دوره مقایسه`}
    </p>
  );
}
export default function MetricCards({ summary, previous, buyers }) {
  const avg = summary.paid ? summary.sales / summary.paid : 0,
    oldAvg = previous.paid ? previous.sales / previous.paid : 0;
  const items = [
    {
      title: "فروش معتبر",
      value: summary.sales,
      unit: "تومان",
      current: summary.sales,
      previous: previous.sales,
      icon: "↗",
    },
    {
      title: "سفارش‌های ثبت‌شده",
      value: summary.orders,
      unit: "سفارش",
      current: summary.orders,
      previous: previous.orders,
      icon: "▤",
    },
    {
      title: "میانگین مبلغ سفارش",
      value: avg,
      unit: "تومان",
      current: avg,
      previous: oldAvg,
      icon: "◈",
    },
    { title: "خریداران یکتا", value: buyers.count, unit: "نفر", icon: "◎" },
  ];
  return (
    <div className="dash-metrics">
      {items.map((item, i) => (
        <section className="dash-metric" key={item.title}>
          <h2 className="dash-metric-label">
            {item.title}
            <span className="dash-metric-icon" aria-hidden="true">
              {item.icon}
            </span>
          </h2>
          <div className="dash-metric-value">
            {number(item.value)}
            <small>{item.unit}</small>
          </div>
          {i === 3 ? (
            <p className="text-xs text-slate-500">
              {number(buyers.repeat)} نفر با خرید تکراری در بازه
            </p>
          ) : (
            <Change {...item} />
          )}
        </section>
      ))}
    </div>
  );
}
