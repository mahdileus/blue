"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import {
  FiShoppingBag,
  FiArrowLeft,
  FiRefreshCw,
  FiAlertCircle,
  FiChevronRight,
  FiChevronLeft,
} from "react-icons/fi";

import { getMyOrders } from "@/lib/api/orders";
import OrderCard from "@/app/components/module/orders/OrderCard";

const buttonClass = `
  inline-flex min-h-10 items-center justify-center gap-2
  rounded-md border border-border bg-white px-4 py-2
  text-xs font-semibold text-text-dark transition-colors
  hover:border-primary hover:text-action
  focus-visible:outline-2 focus-visible:outline-offset-2
  focus-visible:outline-action
  disabled:cursor-not-allowed disabled:opacity-50
`;

function positiveInteger(value, fallback = 1) {
  const number = Number(value);

  return Number.isFinite(number) && number > 0
    ? Math.floor(number)
    : fallback;
}

export default function ProfileOrdersPage() {
  const [page, setPage] = useState(1);
  const [retryKey, setRetryKey] = useState(0);

  const [result, setResult] = useState({
    orders: [],
    pagination: null,
    page: null,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function fetchOrders() {
      setLoading(true);
      setError("");

      try {
        const data = await getMyOrders({
          page,
          limit: 10,
        });

        if (!active) return;

        if (!Array.isArray(data?.orders)) {
          throw new Error("ساختار پاسخ سفارش‌ها معتبر نیست.");
        }

        const totalPages = positiveInteger(
          data?.pagination?.totalPages,
          1
        );

        // اگر تعداد صفحات کاهش یافته باشد، آخرین صفحه معتبر دریافت می‌شود.
        if (page > totalPages) {
          setPage(totalPages);
          return;
        }

        setResult({
          orders: data.orders.filter(Boolean),
          page,
          pagination: {
            totalPages,
            hasPrevPage:
              typeof data?.pagination?.hasPrevPage === "boolean"
                ? data.pagination.hasPrevPage
                : page > 1,

            hasNextPage:
              typeof data?.pagination?.hasNextPage === "boolean"
                ? data.pagination.hasNextPage
                : page < totalPages,
          },
        });
      } catch (requestError) {
        if (!active) return;

        setError(
          requestError?.message ||
          "دریافت سفارش‌ها انجام نشد. دوباره تلاش کنید."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchOrders();

    // پاسخ درخواست قبلی نباید صفحه جدید را بازنویسی کند.
    return () => {
      active = false;
    };
  }, [page, retryKey]);

  const isCurrentPage = result.page === page;
  const showLoading = loading || (!isCurrentPage && !error);

  const orders = isCurrentPage ? result.orders : [];
  const pagination = isCurrentPage ? result.pagination : null;

  function retry() {
    setLoading(true);
    setError("");
    setRetryKey((previous) => previous + 1);
  }

  function changePage(nextPage) {
    if (showLoading || nextPage === page || nextPage < 1) return;

    setLoading(true);
    setError("");
    setPage(nextPage);
  }

  return (
    <section
      dir="rtl"
      className="min-w-0 space-y-5 font-yekan-bakh"
      aria-labelledby="my-orders-title"
    >
      <header className="rounded-md border border-border bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-md bg-fourth text-action">
              <FiShoppingBag
                aria-hidden="true"
                className="h-5 w-5"
                strokeWidth={1.7}
              />
            </span>

            <div className="min-w-0">
              <h1
                id="my-orders-title"
                className="text-lg font-bold leading-8 text-text-dark sm:text-xl"
              >
                سفارش‌های من
              </h1>

              <p className="mt-1 text-xs leading-7 text-text-muted sm:text-sm">
                جزئیات سفارش‌ها، وضعیت پرداخت و ارسال را بررسی کنید.
              </p>
            </div>
          </div>

          <Link href="/products" className={`${buttonClass} shrink-0`}>
            مشاهده فروشگاه
            <FiArrowLeft aria-hidden="true" className="h-4 w-4" />
          </Link>
        </div>
      </header>

      <div aria-busy={showLoading}>
        {showLoading ? (
          <OrdersLoading />
        ) : error ? (
          <div
            role="alert"
            className="rounded-md border border-border bg-white px-4 py-10 text-center"
          >
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-md bg-rose-50 text-rose-700">
              <FiAlertCircle aria-hidden="true" className="h-6 w-6" />
            </span>

            <h2 className="mt-4 text-base font-bold text-text-dark">
              دریافت سفارش‌ها ناموفق بود
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-text-muted">
              {error}
            </p>

            <button
              type="button"
              onClick={retry}
              className={`${buttonClass} mt-5`}
            >
              <FiRefreshCw aria-hidden="true" className="h-4 w-4" />
              تلاش مجدد
            </button>
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-md border border-dashed border-border bg-white px-4 py-12 text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-md bg-fourth text-action">
              <FiShoppingBag
                aria-hidden="true"
                className="h-6 w-6"
                strokeWidth={1.6}
              />
            </span>

            <h2 className="mt-5 text-base font-bold text-text-dark">
              {page === 1
                ? "هنوز سفارشی ثبت نکرده‌اید"
                : "سفارشی در این صفحه وجود ندارد"}
            </h2>

            <p className="mx-auto mt-2 max-w-sm text-sm leading-7 text-text-muted">
              بعد از ثبت سفارش، اطلاعات و وضعیت آن در این بخش نمایش داده می‌شود.
            </p>

            {page > 1 ? (
              <button
                type="button"
                onClick={() => changePage(1)}
                className={`${buttonClass} mt-5`}
              >
                بازگشت به صفحه اول
              </button>
            ) : (
              <Link
                href="/products"
                className="
                  mt-5 inline-flex min-h-10 items-center justify-center
                  gap-2 rounded-md bg-action px-4 py-2
                  text-xs font-semibold text-white
                  hover:opacity-90
                  focus-visible:outline-2 focus-visible:outline-offset-2
                  focus-visible:outline-action
                "
              >
                شروع خرید
                <FiArrowLeft aria-hidden="true" className="h-4 w-4" />
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order, index) => (
              <OrderCard
                key={String(order._id || order.orderNumber || index)}
                order={order}
              />
            ))}
          </div>
        )}
      </div>

      {!showLoading &&
        !error &&
        pagination &&
        pagination.totalPages > 1 && (
          <nav
            aria-label="صفحه‌بندی سفارش‌ها"
            className="flex flex-wrap items-center justify-center gap-2 pt-1"
          >
            <button
              type="button"
              disabled={!pagination.hasPrevPage}
              onClick={() => changePage(page - 1)}
              className={buttonClass}
            >
              <FiChevronRight aria-hidden="true" className="h-4 w-4" />
              قبلی
            </button>

            <span
              aria-live="polite"
              className="px-3 text-xs leading-7 text-text-muted"
            >
              صفحه{" "}
              <span className="font-semibold text-text-dark">
                {page.toLocaleString("fa-IR")}
              </span>{" "}
              از {pagination.totalPages.toLocaleString("fa-IR")}
            </span>

            <button
              type="button"
              disabled={!pagination.hasNextPage}
              onClick={() => changePage(page + 1)}
              className={buttonClass}
            >
              بعدی
              <FiChevronLeft aria-hidden="true" className="h-4 w-4" />
            </button>
          </nav>
        )}
    </section>
  );
}

function OrdersLoading() {
  return (
    <>
      <p role="status" className="sr-only">
        در حال دریافت سفارش‌ها
      </p>

      <div aria-hidden="true" className="space-y-4">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="rounded-md border border-border bg-white p-4 sm:p-5"
          >
            <div className="motion-safe:animate-pulse">
              <div className="flex flex-wrap justify-between gap-4">
                <div className="w-full max-w-xs space-y-3">
                  <div className="h-4 w-2/3 rounded bg-light-gray" />
                  <div className="h-3 w-full rounded bg-light-gray" />
                </div>

                <div className="h-12 w-32 rounded bg-light-gray" />
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                {Array.from({ length: 3 }).map((_, itemIndex) => (
                  <div
                    key={itemIndex}
                    className="h-16 rounded bg-light-gray"
                  />
                ))}
              </div>

              <div className="mt-5 flex justify-end border-t border-border pt-4">
                <div className="h-10 w-32 rounded bg-light-gray" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}