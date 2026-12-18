"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  getAdminOrderDetails,
  updateAdminOrderStatus,
  updateAdminOrderPayment,
  updateAdminShipping,
  updateAdminOrderNote,
} from "@/lib/api/admin/orders";
import AdminOrderPrintActions from "@/app/components/module/orders/AdminOrderPrintActions";

import OrderStatusBadge from "@/app/components/module/orders/OrderStatusBadge";
import PaymentStatusBadge from "@/app/components/module/orders/PaymentStatusBadge";
import OrderItemRow from "@/app/components/module/orders/OrderItemRow";
import OrderSummary from "@/app/components/module/orders/OrderSummary";
import OrderAddressCard from "@/app/components/module/orders/OrderAddressCard";

function formatPrice(price) {
  return new Intl.NumberFormat("fa-IR").format(price ?? 0);
}

function formatDate(date) {
  if (!date) return "-";

  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(date));
}

export default function AdminOrderDetailsPage() {
  const params = useParams();
  const orderId = params?.orderId;

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  const [statusLoading, setStatusLoading] = useState(false);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [shippingLoading, setShippingLoading] = useState(false);
  const [noteLoading, setNoteLoading] = useState(false);

  const [statusValue, setStatusValue] = useState("");
  const [paymentStatusValue, setPaymentStatusValue] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [trackingUrl, setTrackingUrl] = useState("");
  const [shippingMethodName, setShippingMethodName] = useState("");
  const [adminNote, setAdminNote] = useState("");

  const fetchOrder = useCallback(
    async ({ silent = false } = {}) => {
      try {
        setPageError("");

        if (!silent) {
          setLoading(true);
        }

        const response = await getAdminOrderDetails(orderId);

        const data =
          response?.order ||
          response?.data?.order ||
          response?.data ||
          response;

        if (!data) {
          throw new Error("اطلاعات سفارش دریافت نشد");
        }

        setOrder(data);

        setStatusValue(data?.orderStatus || data?.status || "");
        setPaymentStatusValue(
          data?.payment?.status || data?.paymentStatus || ""
        );
        setTrackingNumber(data?.shippingMethod?.trackingNumber || "");
        setTrackingUrl(data?.shippingMethod?.trackingUrl || "");
        setShippingMethodName(data?.shippingMethod?.methodName || "");
        setAdminNote(data?.adminNote || "");
      } catch (err) {
        setPageError(err?.message || "خطا در دریافت سفارش");
      } finally {
        if (!silent) {
          setLoading(false);
        }
      }
    },
    [orderId]
  );


  useEffect(() => {
    if (!orderId) return;
    fetchOrder();
  }, [orderId, fetchOrder]);

  const currentStatus = order?.orderStatus || order?.status || "";
  const isAlreadyShipped = currentStatus === "shipped";

  const shipPayload = () => ({
    status: "shipped",
    trackingNumber: trackingNumber.trim(),
    trackingUrl: trackingUrl.trim(),
  });

  const handleUpdateStatus = async () => {
    try {
      setStatusLoading(true);

      const payload =
        statusValue === "shipped"
          ? shipPayload()
          : { status: statusValue };

      await updateAdminOrderStatus(orderId, payload);

      await fetchOrder({ silent: true });
    } catch (err) {
      alert(err?.message || "خطا در بروزرسانی وضعیت سفارش");
    } finally {
      setStatusLoading(false);
    }
  };

  const handleShipOrder = async () => {
    try {
      setStatusLoading(true);
      setShippingLoading(true);

      await updateAdminOrderStatus(orderId, shipPayload());

      await fetchOrder({ silent: true });
    } catch (err) {
      alert(err?.message || "خطا در ارسال سفارش");
    } finally {
      setStatusLoading(false);
      setShippingLoading(false);
    }
  };


  const handleUpdatePaymentStatus = async () => {
    try {
      setPaymentLoading(true);

      await updateAdminOrderPayment(orderId, {
        status: paymentStatusValue,
      });

      await fetchOrder({ silent: true });
    } catch (err) {
      alert(err?.message || "خطا در بروزرسانی وضعیت پرداخت");
    } finally {
      setPaymentLoading(false);
    }
  };


  const handleUpdateShipping = async () => {
    if (!isAlreadyShipped) {
      await handleShipOrder();
      return;
    }

    try {
      setShippingLoading(true);

      const response = await updateAdminShipping(orderId, {
        methodName: shippingMethodName.trim(),
        trackingNumber: trackingNumber.trim(),
        trackingUrl: trackingUrl.trim(),
      });

      const updatedOrder =
        response?.order ||
        response?.data?.order ||
        response?.data;

      // اگر API خود سفارش کامل را برگرداند، state را بدون پرش آپدیت می‌کنیم
      if (updatedOrder?._id || updatedOrder?.orderNumber) {
        setOrder(updatedOrder);

        setTrackingNumber(
          updatedOrder?.shippingMethod?.trackingNumber || ""
        );
        setTrackingUrl(
          updatedOrder?.shippingMethod?.trackingUrl || ""
        );
        setShippingMethodName(
          updatedOrder?.shippingMethod?.methodName || ""
        );
      } else {
        // اگر API فقط message برگرداند، سفارش کامل را بدون نمایش skeleton مجدد می‌خوانیم
        await fetchOrder({ silent: true });
      }
    } catch (err) {
      alert(err?.message || "خطا در ثبت اطلاعات ارسال");
    } finally {
      setShippingLoading(false);
    }
  };

  const handleUpdateNote = async () => {
    try {
      setNoteLoading(true);

      await updateAdminOrderNote(orderId, adminNote.trim());

      await fetchOrder({ silent: true });
    } catch (err) {
      alert(err?.message || "خطا در ثبت یادداشت");
    } finally {
      setNoteLoading(false);
    }
  };


  if (loading) {
    return (
      <section className="space-y-4">
        <div className="h-24 animate-pulse rounded-3xl bg-slate-100" />
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="h-[500px] rounded-3xl bg-slate-100 lg:col-span-2 animate-pulse" />
          <div className="h-[500px] animate-pulse rounded-3xl bg-slate-100" />
        </div>
      </section>
    );
  }

  if (pageError || !order) {
    return (
      <section className="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-center">
        <h1 className="text-lg font-black text-rose-700">خطا در دریافت سفارش</h1>
        <p className="mt-2 text-sm text-rose-600">{pageError || "سفارش یافت نشد"}</p>
        <button
          onClick={fetchOrder}
          className="mt-4 rounded-2xl bg-rose-600 px-4 py-2 text-sm font-bold text-white"
        >
          تلاش مجدد
        </button>
      </section>
    );
  }

  return (
    <section className="space-y-5">
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-black text-slate-900">
                مدیریت سفارش #{order?.orderNumber || order?._id?.slice(-6)}
              </h1>
              <OrderStatusBadge status={order?.orderStatus || order?.status} />
              <PaymentStatusBadge status={order?.payment?.status || order?.paymentStatus} />
            </div>

            <div className="mt-4 grid gap-2 text-sm text-slate-500 sm:grid-cols-2">
              <p>تاریخ ثبت: {formatDate(order?.createdAt)}</p>
              <p>آخرین بروزرسانی: {formatDate(order?.updatedAt)}</p>
              <p>کاربر: {order?.user?.name || order?.customer?.name || "-"}</p>
              <p>موبایل: {order?.user?.phone || order?.customer?.phone || "-"}</p>
              <p>ایمیل: {order?.user?.email || order?.customer?.email || "-"}</p>
              <p>
                مبلغ کل:{" "}
                {formatPrice(
                  order?.pricing?.totalPayable ??
                  order?.pricing?.totalPrice ??
                  order?.totalAmount ??
                  0
                )}{" "}
                تومان
              </p>
            </div>
          </div>

          <AdminOrderPrintActions order={order} />
        </div>

      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-black text-slate-900">اقلام سفارش</h2>

            <div className="mt-4 space-y-3">
              {Array.isArray(order?.items) && order.items.length > 0 ? (
                order.items.map((item, index) => (
                  <OrderItemRow
                    key={item?._id || `${item?.product}-${index}`}
                    item={item}
                  />
                ))
              ) : (
                <p className="text-sm text-slate-500">آیتمی برای این سفارش یافت نشد.</p>
              )}
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-black text-slate-900">مدیریت وضعیت سفارش</h2>

            <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
              <select
                value={statusValue}
                onChange={(e) => setStatusValue(e.target.value)}
                className="rounded-2xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-slate-400"
              >
                <option value="pending">در انتظار</option>
                <option value="processing">در حال پردازش</option>
                <option value="shipped">ارسال شده</option>
                <option value="delivered">تحویل شده</option>
                <option value="cancelled">لغو شده</option>
                <option value="returned">مرجوع شده</option>
              </select>

              <button
                onClick={handleUpdateStatus}
                disabled={statusLoading}
                className="rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60"
              >
                {statusLoading ? "در حال ذخیره..." : "ذخیره وضعیت سفارش"}
              </button>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-black text-slate-900">مدیریت وضعیت پرداخت</h2>

            <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
              <select
                value={paymentStatusValue}
                onChange={(e) => setPaymentStatusValue(e.target.value)}
                className="rounded-2xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-slate-400"
              >
                <option value="unpaid">پرداخت نشده</option>
                <option value="pending">در انتظار پرداخت</option>
                <option value="paid">پرداخت شده</option>
                <option value="failed">ناموفق</option>
                <option value="refunded">عودت شده</option>
                <option value="cancelled">لغو شده</option>
              </select>

              <button
                onClick={handleUpdatePaymentStatus}
                disabled={paymentLoading}
                className="rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60"
              >
                {paymentLoading ? "در حال ذخیره..." : "ذخیره وضعیت پرداخت"}
              </button>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-black text-slate-900">اطلاعات ارسال</h2>

            {!isAlreadyShipped ? (
              <p className="mt-2 text-xs text-slate-500">
                کد و لینک پیگیری همراه با وضعیت «ارسال شده» در همان یک درخواست می‌روند.
                پیامک جدا برای پیگیری زده نمی‌شود.
              </p>
            ) : (
              <p className="mt-2 text-xs text-slate-500">
                سفارش از قبل ارسال شده. فقط کد یا لینک جدید را از این فرم ذخیره کن.
              </p>
            )}

            <div className="mt-4 grid gap-3">
              <input
                type="text"
                value={shippingMethodName}
                onChange={(e) => setShippingMethodName(e.target.value)}
                placeholder="نام روش یا شرکت ارسال"
                className="rounded-2xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-slate-400"
              />

              <input
                type="text"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                placeholder="کد رهگیری"
                className="rounded-2xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-slate-400"
              />

              <input
                type="text"
                value={trackingUrl}
                onChange={(e) => setTrackingUrl(e.target.value)}
                placeholder="لینک رهگیری"
                className="rounded-2xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-slate-400"
              />

              <button
                onClick={isAlreadyShipped ? handleUpdateShipping : handleShipOrder}
                disabled={shippingLoading || statusLoading}
                className="w-fit rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60"
              >
                {shippingLoading || statusLoading
                  ? "در حال ذخیره..."
                  : isAlreadyShipped
                    ? "ذخیره اطلاعات ارسال"
                    : "ارسال سفارش"}
              </button>
            </div>
          </div>


          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-black text-slate-900">یادداشت داخلی ادمین</h2>

            <div className="mt-4 space-y-3">
              <textarea
                rows={5}
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder="یادداشت داخلی برای پیگیری سفارش"
                className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-slate-400"
              />

              <button
                onClick={handleUpdateNote}
                disabled={noteLoading}
                className="rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60"
              >
                {noteLoading ? "در حال ذخیره..." : "ذخیره یادداشت"}
              </button>
            </div>
          </div>
        </div>

        <div className="space-y-5">
          <OrderSummary pricing={order?.pricing} />
          <OrderAddressCard
            address={order?.shippingAddress}
            shippingMethod={order?.shippingMethod}
          />
        </div>
      </div>
    </section>
  );
}
