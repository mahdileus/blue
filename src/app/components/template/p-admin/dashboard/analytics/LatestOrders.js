import Link from "next/link";
import { Card, Empty, money, date, label } from "./Display";
export default function LatestOrders({ orders }) {
  return (
    <Card title="آخرین سفارش‌ها" subtitle="۶ سفارش آخر در بازه انتخابی">
      {orders.length ? (
        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap text-right text-xs">
            <thead className="border-b border-slate-100 text-slate-400">
              <tr>
                {[
                  "سفارش",
                  "گیرنده",
                  "تاریخ",
                  "مبلغ",
                  "وضعیت سفارش",
                  "پرداخت",
                ].map((title) => (
                  <th key={title} className="px-3 pb-3 font-normal">
                    {title}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.map((order) => (
                <tr key={order._id}>
                  <td className="px-3 py-4 text-slate-800">
                    {order.orderNumber || "—"}
                  </td>
                  <td className="px-3">
                    {order.shippingAddress?.recipientName || "—"}
                  </td>
                  <td className="px-3 text-slate-500">
                    {date(order.createdAt)}
                  </td>
                  <td className="px-3">{money(order.pricing?.totalPrice)}</td>
                  <td className="px-3">{label(order.orderStatus)}</td>
                  <td className="px-3">
                    <span
                      className={`rounded-lg px-2 py-1 ${order.payment?.status === "paid" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}
                    >
                      {label(order.payment?.status)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty />
      )}
      <Link
        href="/p-admin/orders"
        className="mt-5 inline-block text-xs text-indigo-600"
      >
        مشاهده بخش سفارش‌ها ←
      </Link>
    </Card>
  );
}
