import { Card, number, money } from "./Display";
export default function SiteOverview({ overview }) {
  const t = overview.totals;
  return (
    <section aria-label="آمار کل سایت">
      <p className="mb-3 text-xs text-slate-400">
        از ابتدای فعالیت · مستقل از بازه انتخابی
      </p>
      <div className="dash-total-grid">
        {[
          ["کاربران", number(t.users), "حساب ثبت‌شده"],
          ["محصولات", number(t.products), "محصول ثبت‌شده"],
          ["سفارش‌ها", number(t.orders), "سفارش ثبت‌شده"],
          ["مقالات", number(t.articles), "مقاله ثبت‌شده"],
          ["تیکت‌ها", number(t.tickets), "درخواست پشتیبانی"],
          ["فروش کل", money(t.sales), "سفارش پرداخت‌شده و معتبر"],
        ].map(([name, value, description]) => (
          <div key={name} className="dash-total">
            <h2 className="text-xs text-slate-500">{name}</h2>
            <p className="my-3 break-words text-lg font-bold text-slate-900">
              {value}
            </p>
            <p className="text-[11px] text-slate-400">{description}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
export function RevenueOverview({ revenue, totals }) {
  return (
    <Card
      title="تمرکز درآمد"
      subtitle="ماه جاری شمسی · مستقل از فیلتر بالای صفحه"
    >
      <dl className="grid grid-cols-2 gap-6">
        {[
          ["فروش ماه جاری تا اکنون", money(revenue.current)],
          ["فروش کل ماه قبل", money(revenue.previous)],
          ["میانگین فروش ۱۲ ماه اخیر", money(revenue.average)],
          [
            "ماه‌های دارای فروش در ۱۲ ماه",
            `${number(revenue.activeMonths)} ماه`,
          ],
          ["میانگین سفارش معتبر در کل فعالیت", money(totals.average)],
          [
            "رشد ماه جاری نسبت به بخش هم‌طول ماه قبل",
            revenue.growth === null
              ? "بدون مبنای مقایسه"
              : `${revenue.growth > 0 ? "+" : ""}${number(revenue.growth)}٪`,
          ],
        ].map(([name, value]) => (
          <div key={name}>
            <dt className="text-xs leading-6 text-slate-400">{name}</dt>
            <dd className="mt-2 text-sm font-bold text-slate-800">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-6 text-xs leading-6 text-slate-400">
        میانگین ۱۲ ماه شامل ماه جاریِ ناقص و ماه‌های بدون فروش است. مقایسه رشد
        با زمان سپری‌شده مشابه ماه قبل انجام می‌شود؛ اگر ماه قبل کوتاه‌تر باشد
        تا پایان آن ماه محاسبه می‌شود.
      </p>
    </Card>
  );
}
