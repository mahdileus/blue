"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import {
  number,
  date,
  GatewayBadge,
  orderLabels,
  paymentLabels,
} from "./shared";
export default function OrdersTable({
  orders,
  loading,
  selected,
  onSelect,
  onSelectAll,
  onAction,
  busy,
  trash,
}) {
  const check = useRef(null),
    all =
      orders.length > 0 &&
      orders.every((o) => selected.includes(String(o._id)));
  useEffect(() => {
    if (check.current)
      check.current.indeterminate = selected.length > 0 && !all;
  }, [selected, all]);
  return (
    <div className="om-tablewrap">
      <table>
        <thead>
          <tr>
            <th>
              <input
                ref={check}
                aria-label="انتخاب همه سفارش‌های این صفحه"
                type="checkbox"
                checked={all}
                disabled={loading || busy || !orders.length}
                onChange={() => onSelectAll(!all)}
              />
            </th>
            {[
              "شماره سفارش",
              "حساب / گیرنده",
              "وضعیت سفارش",
              "پرداخت",
              "درگاه ثبت‌شده",
              "مبلغ",
              "تاریخ ثبت",
              "عملیات",
            ].map((t) => (
              <th key={t}>{t}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            Array.from({ length: 5 }, (_, i) => (
              <tr key={i}>
                <td colSpan={9}>
                  <div className="om-skeleton" />
                </td>
              </tr>
            ))
          ) : orders.length ? (
            orders.map((order) => {
              const id = String(order._id),
                name =
                  order.user?.name ||
                  order.shippingAddress?.recipientName ||
                  "بدون نام",
                phone =
                  order.user?.phone ||
                  order.shippingAddress?.recipientPhone ||
                  "";
              return (
                <tr
                  key={id}
                  className={selected.includes(id) ? "om-selected" : ""}
                >
                  <td>
                    <input
                      type="checkbox"
                      aria-label={`انتخاب سفارش ${order.orderNumber || id}`}
                      checked={selected.includes(id)}
                      disabled={busy}
                      onChange={() => onSelect(id)}
                    />
                  </td>
                  <td>
                    <strong className="om-number">
                      #{order.orderNumber || id.slice(-6)}
                    </strong>
                    <small>
                      {number(order.totalItems)} کالا{" "}
                      {order.hasPartnerPricing ? "· قیمت همکار" : ""}
                    </small>
                  </td>
                  <td>
                    <span>{name}</span>
                    {phone && (
                      <a className="om-phone" dir="ltr" href={`tel:${phone}`}>
                        {phone}
                      </a>
                    )}
                    {order.shippingAddress?.city && (
                      <small>{order.shippingAddress.city}</small>
                    )}
                  </td>
                  <td>
                    <span className={`om-badge om-${order.orderStatus}`}>
                      {orderLabels[order.orderStatus] || "نامشخص"}
                    </span>
                  </td>
                  <td>
                    <span className={`om-badge om-${order.payment?.status}`}>
                      {paymentLabels[order.payment?.status] || "ثبت نشده"}
                    </span>
                    {order.payment?.refId && (
                      <small title="کد پیگیری پرداخت">
                        {order.payment.refId}
                      </small>
                    )}
                  </td>
                  <td>
                    <GatewayBadge value={order.payment?.gateway} />
                  </td>
                  <td className="om-amount">
                    {number(order.pricing?.totalPrice)}
                    <small>تومان</small>
                  </td>
                  <td>
                    <span className="om-date">{date(order.createdAt)}</span>
                    {trash && (
                      <small>حذف مدیریتی: {date(order.adminDeletedAt)}</small>
                    )}
                  </td>
                  <td>
                    <div className="om-rowactions">
                      <Link href={`/p-admin/orders/${id}`}>جزئیات ↗</Link>
                      <button
                        disabled={busy}
                        type="button"
                        className={trash ? "om-restore" : "om-delete"}
                        onClick={() => onAction([id])}
                      >
                        {trash ? "بازیابی" : "حذف نرم"}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })
          ) : (
            <tr>
              <td colSpan={9} className="om-empty">
                <strong>سفارشی پیدا نشد</strong>
                <p>جست‌وجو یا فیلترها را تغییر دهید.</p>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
