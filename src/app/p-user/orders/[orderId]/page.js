"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { FiArrowRight, FiCreditCard, FiRefreshCw } from "react-icons/fi";

import { getOrderDetails } from "@/lib/api/orders";
import { initPayment } from "@/lib/api/payments";

import OrderStatusBadge from "@/app/components/module/orders/OrderStatusBadge";
import PaymentStatusBadge from "@/app/components/module/orders/PaymentStatusBadge";
import CancelOrderButton from "@/app/components/module/orders/CancelOrderButton";
import OrderItemRow from "@/app/components/module/orders/OrderItemRow";
import OrderSummary from "@/app/components/module/orders/OrderSummary";
import OrderAddressCard from "@/app/components/module/orders/OrderAddressCard";
import UserOrderPrintActions from "@/app/components/module/orders/UserOrderPrintActions";

import {
  orderCardClass,
  orderButtonClass,
  formatDate,
  formatNumber,
  money,
  numberValue,
  normalizeStatus,
  paymentMethodLabel,
} from "@/app/components/module/orders/orderDetailsUtils";

export default function OrderDetailsPage() {
  const params = useParams();
  const orderId = typeof params?.orderId === "string" ? params.orderId : "";

  // با تغییر مسیر، وضعیت درخواست و عملیات سفارش قبلی پاک می‌شود.
  return <OrderDetails key={orderId} orderId={orderId} />;
}

function OrderDetails({ orderId }) {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  const [fetchError, setFetchError] = useState("");
  const [paymentError, setPaymentError] = useState("");

  const [retryLoading, setRetryLoading] = useState(false);
  const [cancelBusy, setCancelBusy] = useState(false);

  const operationRef = useRef(null);
  const mountedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setFetchError("");

      try {
        if (!orderId) throw new Error("شناسه سفارش معتبر نیست.");

        const data = await getOrderDetails(orderId);

        if (!data || typeof data !== "object" || !data._id) {
          throw new Error("سفارش یافت نشد.");
        }

        if (active) setOrder(data);
      } catch (error) {
        if (active) {
          setFetchError(error?.message || "دریافت سفارش ناموفق بود.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [orderId, reloadKey]);

  const orderStatus = normalizeStatus(order?.orderStatus || order?.status);
  const paymentStatus = normalizeStatus(
    order?.payment?.status || order?.paymentStatus
  );
  const paymentMethod = normalizeStatus(
    order?.payment?.method || order?.paymentMethod
  );

  const items = Array.isArray(order?.items) ? order.items : [];

  const totalItems =
    order?.summary?.totalItems ??
    order?.totalItems ??
    items.reduce(
      (sum, item) => sum + Math.max(0, numberValue(item?.quantity)),
      0
    );

  const canRetryPayment =
    paymentMethod === "online" &&
    ["unpaid", "failed", "cancelled"].includes(paymentStatus) &&
    orderStatus === "pending";

  function retryFetch() {
    setLoading(true);
    setReloadKey((previous) => previous + 1);
  }

  async function handleRetryPayment() {
    if (!canRetryPayment || operationRef.current) return;

    operationRef.current = "payment";
    setRetryLoading(true);
    setPaymentError("");

    try {
      const data = await initPayment({
        orderId: order._id,
        gateway: ["zibal", "sep"].includes(order?.payment?.gateway)
          ? order.payment.gateway
          : "zibal",
      });

      if (!mountedRef.current) return;

      const rawUrl = data?.paymentUrl || data?.url;

      if (typeof rawUrl !== "string" || !rawUrl.trim()) {
        throw new Error("لینک پرداخت دریافت نشد.");
      }

      const url = new URL(rawUrl, window.location.origin);

      if (!["https:", "http:"].includes(url.protocol)) {
        throw new Error("آدرس درگاه پرداخت معتبر نیست.");
      }

      window.location.assign(url.href);
    } catch (error) {
      if (!mountedRef.current) return;

      operationRef.current = null;
      setRetryLoading(false);
      setPaymentError(
        error?.message || "انتقال به درگاه پرداخت انجام نشد."
      );
    }
  }

  function beginCancellation() {
    if (operationRef.current) return false;
    operationRef.current = "cancel";
    return true;
  }

  function endCancellation() {
    if (operationRef.current === "cancel") {
      operationRef.current = null;
    }
  }

  function handleCancelled(updatedOrder) {
    // تنها اطلاعات برگشتی سرور ادغام می‌شود؛ تاریخ یا وضعیت پرداخت ساخته نمی‌شود.
    setOrder((previous) => {
      const update = updatedOrder || {};

      return {
        ...previous,
        ...update,
        payment: {
          ...previous.payment,
          ...(update.payment || {}),
          ...(update.paymentStatus
            ? { status: update.paymentStatus }
            : {}),
        },
        cancellation: {
          ...previous.cancellation,
          ...(update.cancellation || {}),
          ...(update.cancelledAt
            ? { cancelledAt: update.cancelledAt }
            : {}),
          ...(update.cancelReason
            ? { cancelReason: update.cancelReason }
            : {}),
        },
      };
    });

    setPaymentError("");
    retryFetch();
  }

  if (loading) {
    return (
      <section aria-busy="true" className="space-y-4">
        <p role="status" className="sr-only">
          در حال دریافت جزئیات سفارش
        </p>

        <div aria-hidden="true" className={`${orderCardClass} motion-safe:animate-pulse`}>
          <div className="h-5 w-40 rounded bg-light-gray" />
          <div className="mt-4 h-12 rounded bg-light-gray" />
        </div>

        <div aria-hidden="true" className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
          <div className={`${orderCardClass} h-80 motion-safe:animate-pulse`}>
            <div className="h-full rounded bg-light-gray" />
          </div>
          <div className={`${orderCardClass} h-80 motion-safe:animate-pulse`}>
            <div className="h-full rounded bg-light-gray" />
          </div>
        </div>
      </section>
    );
  }

  if (fetchError || !order) {
    return (
      <section className={`${orderCardClass} text-center`}>
        <h1 className="text-base font-bold text-text-dark">
          دریافت سفارش ناموفق بود
        </h1>

        <p role="alert" className="mt-3 text-sm leading-7 text-rose-700">
          {fetchError || "سفارش یافت نشد."}
        </p>

        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <button type="button" onClick={retryFetch} className={orderButtonClass}>
            <FiRefreshCw aria-hidden="true" />
            تلاش مجدد
          </button>

          <Link href="/p-user/orders" className={orderButtonClass}>
            بازگشت به سفارش‌ها
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section dir="rtl" className="min-w-0 space-y-5 font-yekan-bakh">
      <Link
        href="/p-user/orders"
        className="inline-flex min-h-9 items-center gap-2 rounded-sm text-xs text-text-muted hover:text-action focus-visible:outline-2 focus-visible:outline-action"
      >
        <FiArrowRight aria-hidden="true" className="h-4 w-4" />
        بازگشت به سفارش‌ها
      </Link>

      <header className={orderCardClass}>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-lg font-bold leading-8 text-text-dark">
            سفارش{" "}
            <bdi dir="ltr">
              #{String(order.orderNumber || String(order._id).slice(-6))}
            </bdi>
          </h1>

          <OrderStatusBadge status={orderStatus} />
          <PaymentStatusBadge status={paymentStatus} />
        </div>

        <dl className="mt-5 grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
          <Detail label="تاریخ ثبت" value={formatDate(order.createdAt)} />
          <Detail label="آخرین به‌روزرسانی" value={formatDate(order.updatedAt)} />
          <Detail label="تعداد کالا" value={`${formatNumber(totalItems)} عدد`} />
          <Detail label="روش پرداخت" value={paymentMethodLabel(paymentMethod)} />
          <Detail
            label="درگاه پرداخت"
            value={
              order.payment?.gateway === "zibal"
                ? "زیبال"
                : order.payment?.gateway === "sep" || order.payment?.gateway === "saman"
                  ? "سپ (سامان)"
                  : order.payment?.gateway || "ثبت نشده"
            }
          />
          <Detail label="مبلغ پرداخت" value={money(order.payment?.amount)} />
        </dl>

        <div className="mt-5 flex flex-wrap items-start gap-2 border-t border-border pt-4">
          <UserOrderPrintActions order={order} />

          {canRetryPayment && (
            <button
              type="button"
              onClick={handleRetryPayment}
              disabled={retryLoading || cancelBusy}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-action px-4 py-2 text-xs font-semibold text-white hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action disabled:cursor-wait disabled:opacity-50"
            >
              <FiCreditCard aria-hidden="true" className="h-4 w-4" />
              {retryLoading
                ? "در حال انتقال…"
                : paymentStatus === "unpaid"
                  ? "پرداخت سفارش"
                  : "پرداخت مجدد"}
            </button>
          )}

          <CancelOrderButton
            orderId={order._id}
            orderStatus={orderStatus}
            paymentStatus={paymentStatus}
            disabled={retryLoading}
            onBeforeCancel={beginCancellation}
            onAfterCancel={endCancellation}
            onBusyChange={setCancelBusy}
            onCancelled={handleCancelled}
          />
        </div>

        {paymentError && (
          <p role="alert" className="mt-4 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs leading-7 text-rose-700">
            {paymentError}
          </p>
        )}

        {orderStatus === "cancelled" && (
          <div className="mt-4 rounded-md border border-rose-200 bg-rose-50 p-3">
            <p className="text-xs font-semibold text-rose-800">
              این سفارش لغو شده است.
            </p>

            {order.cancellation?.cancelledAt && (
              <p className="mt-2 text-xs leading-7 text-rose-700">
                تاریخ لغو: {formatDate(order.cancellation.cancelledAt)}
              </p>
            )}

            {order.cancellation?.cancelReason && (
              <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-7 text-rose-700">
                دلیل: {order.cancellation.cancelReason}
              </p>
            )}
          </div>
        )}
      </header>

      <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-5">
          <section className={orderCardClass}>
            <h2 className="text-base font-bold text-text-dark">
              اقلام سفارش
            </h2>

            <div className="mt-4 space-y-3">
              {items.length ? (
                items.map((item, index) => (
                  <OrderItemRow
                    key={`${String(item?._id || "item")}-${index}`}
                    item={item}
                  />
                ))
              ) : (
                <p className="text-sm leading-7 text-text-muted">
                  کالایی برای این سفارش ثبت نشده است.
                </p>
              )}
            </div>
          </section>

          {order.customerNote && (
            <section className={orderCardClass}>
              <h2 className="text-sm font-bold text-text-dark">
                توضیحات شما
              </h2>

              <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-8 text-text-muted">
                {order.customerNote}
              </p>
            </section>
          )}
        </div>

        <div className="min-w-0 space-y-5">
          <OrderSummary
            pricing={order.pricing}
            shippingMethod={order.shippingMethod}
          />

          <OrderAddressCard
            address={order.shippingAddress}
            shippingMethod={order.shippingMethod}
          />
        </div>
      </div>
    </section>
  );
}

function Detail({ label, value }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] leading-6 text-text-muted">{label}</dt>
      <dd className="mt-1 break-words text-xs font-medium leading-7 text-text-dark">
        {value}
      </dd>
    </div>
  );
}