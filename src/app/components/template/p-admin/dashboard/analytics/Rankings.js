import { Card, Empty, number, money } from "./Display";
export default function Rankings({ items, buyers = false }) {
  const max = Math.max(
    1,
    ...items.map((item) => (buyers ? item.sales : item.quantity)),
  );
  return (
    <Card
      title={buyers ? "خریداران برتر" : "محصولات پرفروش"}
      subtitle={
        buyers
          ? "رتبه‌بندی با مبلغ سفارش معتبر · نام گیرنده آخرین سفارش"
          : "بر اساس تعداد فروش · مبلغ کالا پیش از تخفیف کوپن و هزینه ارسال"
      }
    >
      {items.length ? (
        <ol className="space-y-5">
          {items.map((item, index) => (
            <li key={item._id || index} className="flex gap-3">
              <span className="pt-1 text-xs text-slate-400">
                {number(index + 1).padStart(2, "۰")}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm leading-6 text-slate-700">
                  {buyers
                    ? item.name || "بدون نام"
                    : item.title || "محصول بدون عنوان"}
                </p>
                <div className="my-2 flex flex-wrap justify-between gap-1 text-xs text-slate-400">
                  <span>
                    {number(buyers ? item.orders : item.quantity)}{" "}
                    {buyers ? "سفارش" : "عدد"}
                  </span>
                  <span>{money(item.sales)}</span>
                </div>
                <div className="h-1 rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-indigo-300"
                    style={{
                      width: `${((buyers ? item.sales : item.quantity) / max) * 100}%`,
                    }}
                  />
                </div>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <Empty />
      )}
    </Card>
  );
}
