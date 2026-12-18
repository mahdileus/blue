"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

import {
  FiCheckCircle,
  FiXCircle,
  FiAlertCircle,
  FiClock,
  FiShoppingBag,
  FiRefreshCw,
  FiArrowRight,
} from "react-icons/fi";

const resultConfig = {
  success: {
    icon: FiCheckCircle,
    title: "پرداخت با موفقیت انجام شد",
    description:
      "برای مشاهده جزئیات سفارش و پیگیری مراحل آماده‌سازی، به بخش سفارش‌های خود مراجعه کنید.",
    label: "موفق",
    iconClass: "bg-emerald-50 text-emerald-700",
    statusClass: "text-emerald-700",
  },

  failed: {
    icon: FiXCircle,
    title: "پرداخت تکمیل نشد",
    description:
      "پرداخت شما تأیید نشد. وضعیت سفارش را بررسی کنید و در صورت نیاز دوباره اقدام کنید.",
    label: "ناموفق",
    iconClass: "bg-rose-50 text-rose-700",
    statusClass: "text-rose-700",
  },

  canceled: {
    icon: FiAlertCircle,
    title: "پرداخت لغو شد",
    description:
      "فرایند پرداخت لغو شده است. در صورت تمایل می‌توانید برای ادامه خرید دوباره اقدام کنید.",
    label: "لغو شده",
    iconClass: "bg-amber-50 text-amber-700",
    statusClass: "text-amber-700",
  },

  pending: {
    icon: FiClock,
    title: "نتیجه پرداخت هنوز مشخص نیست",
    description:
      "برای بررسی نتیجه نهایی، به بخش سفارش‌ها مراجعه کنید. تا مشخص‌شدن وضعیت، پرداخت را تکرار نکنید.",
    label: "نیازمند بررسی",
    iconClass: "bg-fourth text-action",
    statusClass: "text-action",
  },
};

const primaryClass = `
  inline-flex min-h-12 items-center justify-center gap-2
  rounded-sm bg-action px-4 py-3
  text-sm font-semibold text-white
  transition-colors hover:bg-text-dark
  focus-visible:outline-2 focus-visible:outline-offset-2
  focus-visible:outline-action
`;

const secondaryClass = `
  inline-flex min-h-12 items-center justify-center gap-2
  rounded-sm border border-border bg-white px-4 py-3
  text-sm font-medium text-text-dark
  transition-colors hover:border-action hover:text-action
  focus-visible:outline-2 focus-visible:outline-offset-2
  focus-visible:outline-action
`;

export default function CheckoutResultContent() {
  const searchParams = useSearchParams();

  const requestedStatus = searchParams.get("status");

  const status = Object.prototype.hasOwnProperty.call(
    resultConfig,
    requestedStatus
  )
    ? requestedStatus
    : "pending";

  const orderId = searchParams.get("orderId")?.trim() || "";
  const message = searchParams.get("message")?.trim() || "";

  const config = resultConfig[status];
  const Icon = config.icon;

  const isSuccess = status === "success";
  const isPending = status === "pending";
  const canRetry = status === "failed" || status === "canceled";

  const retryHref = orderId
    ? `/checkout?retryOrderId=${encodeURIComponent(orderId)}`
    : "/checkout";

  return (
    <main
      dir="rtl"
      className="
        flex min-h-[70vh] items-center justify-center
        bg-light-gray px-4 py-10
        font-yekan-bakh text-text md:py-14
      "
    >
      <section
        aria-labelledby="payment-result-title"
        className="
          w-full max-w-xl rounded-md
          border border-border bg-white
        "
      >
        <div className="border-b border-border px-5 py-4 sm:px-7">
          <p className="text-xs font-medium text-text-muted">
            دیجی باربر
            <span aria-hidden="true" className="mx-2 text-border">
              /
            </span>
            نتیجه پرداخت
          </p>
        </div>

        <div className="p-5 sm:p-8">
          <header className="text-center">
            <span
              className={`
                mx-auto grid h-14 w-14 place-items-center
                rounded-full ${config.iconClass}
              `}
            >
              <Icon
                aria-hidden="true"
                strokeWidth={1.6}
                className="h-7 w-7"
              />
            </span>

            <h1
              id="payment-result-title"
              className="
                mt-5 text-lg font-bold leading-8
                text-text-dark sm:text-xl
              "
            >
              {config.title}
            </h1>

            <p className="mx-auto mt-3 max-w-sm text-xs leading-7 text-text-muted">
              {config.description}
            </p>
          </header>

          <dl className="mt-7 divide-y divide-border border-y border-border">
            <div className="flex items-center justify-between gap-4 py-4">
              <dt className="text-xs text-text-muted">
                وضعیت پرداخت
              </dt>

              <dd className={`text-xs font-semibold ${config.statusClass}`}>
                {config.label}
              </dd>
            </div>

            {orderId && (
              <div className="flex flex-wrap items-start justify-between gap-3 py-4">
                <dt className="shrink-0 text-xs text-text-muted">
                  شناسه سفارش
                </dt>

                <dd
                  dir="ltr"
                  className="
                    min-w-0 max-w-full break-all
                    text-left font-mono text-xs
                    leading-6 text-text-dark
                  "
                >
                  {orderId}
                </dd>
              </div>
            )}
          </dl>

          {message && (
            <div className="mt-4 rounded-sm border border-border bg-light-gray p-3">
              <p className="text-[11px] font-semibold text-text-dark">
                توضیحات بازگشت از پرداخت
              </p>

              <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-7 text-text-muted">
                {message.slice(0, 500)}
              </p>
            </div>
          )}

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {canRetry ? (
              <Link href={retryHref} className={primaryClass}>
                <FiRefreshCw aria-hidden="true" className="h-4 w-4" />
                تلاش مجدد برای پرداخت
              </Link>
            ) : (
              <Link href="/p-user/orders" className={primaryClass}>
                <FiShoppingBag aria-hidden="true" className="h-4 w-4" />
                {isPending ? "پیگیری وضعیت سفارش" : "مشاهده سفارش‌ها"}
              </Link>
            )}

            <Link href="/" className={secondaryClass}>
              <FiArrowRight aria-hidden="true" className="h-4 w-4" />
              بازگشت به فروشگاه
            </Link>
          </div>

          {canRetry && (
            <Link
              href="/p-user/orders"
              className="
                mt-3 flex min-h-10 items-center justify-center
                rounded-sm text-xs text-text-muted
                transition-colors hover:text-action
                focus-visible:outline-2 focus-visible:outline-action
              "
            >
              بررسی سفارش‌های من
            </Link>
          )}

          {!isSuccess && (
            <p className="mt-5 border-t border-border pt-4 text-xs leading-7 text-text-muted">
              اگر مبلغی از حساب شما کسر شده است، ابتدا وضعیت سفارش را
              بررسی کنید. برای پیگیری، شناسه سفارش و اطلاعات تراکنش را
              نگه دارید و با پشتیبانی تماس بگیرید.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}