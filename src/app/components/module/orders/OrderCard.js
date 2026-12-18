"use client";

import Link from "next/link";
import { useRef, useState } from "react";

import {
  FiArrowLeft,
  FiCreditCard,
  FiPackage,
} from "react-icons/fi";

import { initPayment } from "@/lib/api/payments";

import OrderStatusBadge from "./OrderStatusBadge";
import PaymentStatusBadge from "./PaymentStatusBadge";

function toNumber(value, fallback = 0) {
  if (value === null || value === undefined || value === "") {
    return fallback;
  }

  const number = Number(value);

  return Number.isFinite(number) ? number : fallback;
}

function formatNumber(value) {
  return new Intl.NumberFormat("fa-IR").format(toNumber(value));
}

function formatDate(value) {
  if (!value) return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return null;

  return {
    iso: date.toISOString(),
    label: new Intl.DateTimeFormat("fa-IR", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Tehran",
    }).format(date),
  };
}

function normalizeStatus(value) {
  const status = String(value || "").trim().toLowerCase();

  return status === "canceled" ? "cancelled" : status;
}

function getPaymentMethodLabel(method) {
  const labels = {
    online: "پرداخت آنلاین",
    cod: "پرداخت در محل",
    cash: "پرداخت در محل",
    cash_on_delivery: "پرداخت در محل",
    wallet: "کیف پول",
  };

  return labels[method] || "نامشخص";
}

function getItemTitle(item) {
  return (
    item?.title ||
    item?.productSnapshot?.title ||
    item?.product?.title ||
    "محصول"
  );
}

export default function OrderCard({ order }) {
  const retryLock = useRef(false);

  const [retryLoading, setRetryLoading] = useState(false);
  const [error, setError] = useState("");

  if (!order) return null;

  const orderId = order._id ? String(order._id) : "";

  const orderNumber =
    order.orderNumber || orderId.slice(-6) || "نامشخص";

  const paymentMethod = String(
    order.payment?.method || order.paymentMethod || ""
  ).trim().toLowerCase();

  const paymentStatus = normalizeStatus(
    order.payment?.status || order.paymentStatus
  );

  const orderStatus = normalizeStatus(
    order.orderStatus || order.status
  );

  const totalPrice =
    order.pricing?.totalPayable ??
    order.pricing?.totalPrice ??
    order.totalPrice ??
    order.totalAmount ??
    0;

  const items = Array.isArray(order.items) ? order.items : [];

  const previewItems =
    Array.isArray(order.itemsPreview) && order.itemsPreview.length
      ? order.itemsPreview.slice(0, 3)
      : items.slice(0, 3);

  // اگر مجموع تعداد ارسال نشده باشد، فقط از آرایه کامل items محاسبه می‌شود.
  const totalItems =
    order.totalItems !== null && order.totalItems !== undefined
      ? Math.max(0, toNumber(order.totalItems))
      : Array.isArray(order.items)
        ? items.reduce(
            (sum, item) => sum + Math.max(0, toNumber(item?.quantity)),
            0
          )
        : null;

  const date = formatDate(order.createdAt);

  const shippingName =
    order.shippingMethod?.methodName ||
    order.shippingMethod?.name ||
    "نامشخص";

  const canRetryPayment =
    Boolean(orderId) &&
    paymentMethod === "online" &&
    ["unpaid", "failed", "cancelled"].includes(paymentStatus) &&
    orderStatus === "pending";

  async function handleRetryPayment() {
    if (retryLock.current || !canRetryPayment) return;

    retryLock.current = true;
    setRetryLoading(true);
    setError("");

    try {
      const data = await initPayment({
        orderId,
        gateway: ["zibal", "sep"].includes(order?.payment?.gateway)
          ? order.payment.gateway
          : "zibal",
      });

      const paymentUrl = data?.paymentUrl || data?.url;

      if (typeof paymentUrl !== "string" || !paymentUrl.trim()) {
        throw new Error("لینک پرداخت دریافت نشد.");
      }

      let destination;

      try {
        destination = new URL(paymentUrl, window.location.origin);
      } catch {
        throw new Error("آدرس درگاه پرداخت معتبر نیست.");
      }

      if (!["https:", "http:"].includes(destination.protocol)) {
        throw new Error("آدرس درگاه پرداخت معتبر نیست.");
      }

      window.location.assign(destination.href);

      // تا زمان انتقال، دکمه قفل می‌ماند.
    } catch (requestError) {
      setError(
        requestError?.message ||
        "انتقال به درگاه پرداخت انجام نشد. دوباره تلاش کنید."
      );

      retryLock.current = false;
      setRetryLoading(false);
    }
  }

  return (
    <article className="min-w-0 rounded-2xl border border-border bg-white">
      <div className="p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="break-words text-sm font-bold leading-7 text-text-dark">
                سفارش{" "}
                <bdi dir="ltr">#{String(orderNumber)}</bdi>
              </h2>

              <OrderStatusBadge status={orderStatus} />
              <PaymentStatusBadge status={paymentStatus} />
            </div>

            <dl className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
              <InfoItem label="تاریخ ثبت">
                {date ? (
                  <time dateTime={date.iso}>{date.label}</time>
                ) : (
                  "نامشخص"
                )}
              </InfoItem>

              <InfoItem label="تعداد کالا">
                {totalItems === null
                  ? "نامشخص"
                  : `${formatNumber(totalItems)} عدد`}
              </InfoItem>

              <InfoItem label="روش پرداخت">
                {getPaymentMethodLabel(paymentMethod)}
              </InfoItem>

              <InfoItem label="روش ارسال">
                {shippingName}
              </InfoItem>
            </dl>
          </div>

          <div className="shrink-0 rounded-md border border-border bg-light-gray px-4 py-3 lg:min-w-44">
            <p className="text-[11px] text-text-muted">
              مبلغ نهایی سفارش
            </p>

            <p className="mt-2 flex flex-wrap items-baseline gap-1.5">
              <strong className="text-lg font-bold text-text-dark">
                {formatNumber(totalPrice)}
              </strong>

              <span className="text-[10px] text-text-muted">
                تومان
              </span>
            </p>
          </div>
        </div>

        {previewItems.length > 0 && (
          <div className="mt-5 border-t border-border pt-4">
            <ul className="grid gap-3 md:grid-cols-3">
              {previewItems.map((item, index) => {
                const title = getItemTitle(item);

                const variant =
                  item?.variantName ||
                  item?.variantSnapshot?.value;

                const variantLabel =
                  typeof variant === "string" ||
                  typeof variant === "number"
                    ? String(variant)
                    : "";

                return (
                  <li
                    key={`${String(item?._id || "item")}-${index}`}
                    className="min-w-0 rounded-md bg-light-gray p-3"
                  >
                    <div className="flex items-start gap-2">
                      <FiPackage
                        aria-hidden="true"
                        className="mt-1 h-4 w-4 shrink-0 text-action"
                        strokeWidth={1.7}
                      />

                      <p
                        title={title}
                        className="line-clamp-2 text-xs font-medium leading-6 text-text-dark"
                      >
                        {title}
                      </p>
                    </div>

                    {variantLabel && (
                      <p className="mt-2 break-words text-[11px] leading-6 text-text-muted">
                        تنوع: {variantLabel}
                      </p>
                    )}

                    <p className="mt-1 text-[11px] leading-6 text-text-muted">
                      تعداد: {formatNumber(item?.quantity)}
                    </p>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      <footer className="border-t border-border px-4 py-3 sm:px-5">
        {error && (
          <p
            role="alert"
            className="mb-3 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs leading-7 text-rose-700"
          >
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2">
          {orderId && (
            <Link
              href={`/p-user/orders/${encodeURIComponent(orderId)}`}
              className="
                inline-flex min-h-10 items-center justify-center gap-2
                rounded-2xl border border-border bg-white px-4 py-2
                text-xs font-semibold text-text-dark transition-colors
                hover:border-primary hover:text-action
                focus-visible:outline-2 focus-visible:outline-offset-2
                focus-visible:outline-action
              "
            >
              جزئیات سفارش
              <FiArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          )}

          {canRetryPayment && (
            <button
              type="button"
              onClick={handleRetryPayment}
              disabled={retryLoading}
              aria-busy={retryLoading}
              className="
                inline-flex min-h-10 items-center justify-center gap-2
                rounded-full bg-action px-4 py-2
                text-xs font-semibold text-white transition-opacity
                hover:opacity-90
                focus-visible:outline-2 focus-visible:outline-offset-2
                focus-visible:outline-action
                disabled:cursor-wait disabled:opacity-60
              "
            >
              <FiCreditCard aria-hidden="true" className="h-4 w-4" />

              {retryLoading
                ? "در حال انتقال…"
                : paymentStatus === "unpaid"
                  ? "پرداخت سفارش"
                  : "پرداخت مجدد"}
            </button>
          )}
        </div>
      </footer>
    </article>
  );
}

function InfoItem({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] leading-6 text-text-muted">
        {label}
      </dt>

      <dd className="mt-0.5 break-words text-xs font-medium leading-6 text-text-dark">
        {children}
      </dd>
    </div>
  );
}