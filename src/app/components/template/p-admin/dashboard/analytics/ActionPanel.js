import Link from "next/link";
import { Card, Empty, number } from "./Display";
export default function ActionPanel({ queueCount, lowStockCount, inventory }) {
  return (
    <Card
      title="نیازمند پیگیری"
      subtitle="وضعیت فعلی فروشگاه · مستقل از بازه گزارش"
    >
      <Link
        href="/p-admin/orders"
        className="flex items-center justify-between gap-3 rounded-xl bg-indigo-50 p-4 text-sm text-indigo-800"
      >
        <span>پرداخت‌شده و در انتظار پردازش / ارسال</span>
        <strong>{number(queueCount)}</strong>
      </Link>
      <div className="mb-3 mt-6 flex justify-between text-xs text-slate-500">
        <span>کالا یا تنوع با موجودی حداکثر ۵</span>
        <span>{number(lowStockCount)} مورد</span>
      </div>
      {inventory.length ? (
        <ul className="divide-y divide-slate-100">
          {inventory.map((item, index) => (
            <li
              key={`${item._id}-${index}`}
              className="flex items-center justify-between gap-3 py-3"
            >
              <Link
                href={`/p-admin/products/${encodeURIComponent(item.slug)}`}
                className="min-w-0 text-xs leading-6 text-slate-600 hover:text-indigo-600"
              >
                {item.title}
                {item.name && (
                  <span className="block text-slate-400">{item.name}</span>
                )}
              </Link>
              <span
                className={`shrink-0 text-xs ${item.stock === 0 ? "text-rose-600" : "text-amber-700"}`}
              >
                {item.stock === 0 ? "ناموجود" : `${number(item.stock)} عدد`}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>محصول منتشرشده‌ای با موجودی کم پیدا نشد.</Empty>
      )}
      {lowStockCount > inventory.length && (
        <p className="mt-3 text-xs text-slate-400">
          نمایش {number(inventory.length)} مورد از {number(lowStockCount)} مورد
        </p>
      )}
    </Card>
  );
}
