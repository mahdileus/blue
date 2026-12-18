// app/payment/result/page.js
"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";

// ═══════════════════════════════════════
//  کامپوننت اصلی (با Suspense wrapper)
// ═══════════════════════════════════════
export default function PaymentResultPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <PaymentResultContent />
    </Suspense>
  );
}

// ═══════════════════════════════════════
//  محتوای اصلی صفحه
// ═══════════════════════════════════════
function PaymentResultContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [countdown, setCountdown] = useState(10);

  const status = searchParams.get("status");
  const orderId = searchParams.get("orderId");
  const refId = searchParams.get("refId");
  const invoiceId = searchParams.get("invoiceId");
  const message = searchParams.get("message");
  const isDuplicate = searchParams.get("duplicate") === "true";

  // شمارش معکوس برای redirect خودکار
  useEffect(() => {
    if (status === "success") {
      const timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            router.push(`/orders/${orderId}`);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [status, orderId, router]);

  // رندر بر اساس وضعیت
  if (status === "success") {
    return <SuccessResult 
      orderId={orderId} 
      refId={refId} 
      invoiceId={invoiceId}
      isDuplicate={isDuplicate}
      countdown={countdown}
    />;
  }

  if (status === "cancelled") {
    return <CancelledResult orderId={orderId} />;
  }

  if (status === "failed") {
    return <FailedResult orderId={orderId} message={message} />;
  }

  return <ErrorResult message={message} />;
}

// ═══════════════════════════════════════
//  پرداخت موفق
// ═══════════════════════════════════════
function SuccessResult({ orderId, refId, invoiceId, isDuplicate, countdown }) {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-8">
        {/* آیکون موفقیت */}
        <div className="flex justify-center mb-6">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center">
            <svg
              className="w-12 h-12 text-green-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>
        </div>

        {/* عنوان */}
        <h1 className="text-2xl font-bold text-center text-gray-900 mb-2">
          {isDuplicate ? "پرداخت قبلاً انجام شده" : "پرداخت موفق"}
        </h1>
        
        <p className="text-center text-gray-600 mb-8">
          {isDuplicate 
            ? "این تراکنش قبلاً تأیید شده است"
            : "سفارش شما با موفقیت ثبت شد"
          }
        </p>

        {/* جزئیات */}
        <div className="bg-gray-50 rounded-xl p-6 mb-6 space-y-4">
          <div className="flex justify-between items-center pb-4 border-b border-gray-200">
            <span className="text-gray-600">شماره پیگیری</span>
            <span className="font-bold text-gray-900 font-mono">{refId}</span>
          </div>

          <div className="flex justify-between items-center pb-4 border-b border-gray-200">
            <span className="text-gray-600">شماره سفارش</span>
            <span className="font-medium text-gray-900">{orderId?.slice(-8)}</span>
          </div>

          {invoiceId && (
            <div className="flex justify-between items-center">
              <span className="text-gray-600">شماره فاکتور</span>
              <span className="font-medium text-gray-900">{invoiceId.slice(-8)}</span>
            </div>
          )}
        </div>

        {/* پیام راهنما */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
          <p className="text-sm text-blue-800 text-center">
            شماره پیگیری را برای پیگیری سفارش نزد خود نگه دارید
          </p>
        </div>

        {/* دکمه‌ها */}
        <div className="space-y-3">
          <Link
            href={`/orders/${orderId}`}
            className="block w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-xl text-center transition-colors"
          >
            مشاهده جزئیات سفارش
          </Link>

          {invoiceId && (
            <Link
              href={`/invoices/${invoiceId}`}
              className="block w-full bg-gray-100 hover:bg-gray-200 text-gray-900 font-medium py-3 px-4 rounded-xl text-center transition-colors"
            >
              دانلود فاکتور
            </Link>
          )}

          <Link
            href="/"
            className="block w-full text-gray-600 hover:text-gray-900 font-medium py-3 px-4 text-center transition-colors"
          >
            بازگشت به صفحه اصلی
          </Link>
        </div>

        {/* شمارش معکوس */}
        {countdown > 0 && (
          <p className="text-center text-sm text-gray-500 mt-6">
            انتقال خودکار به صفحه سفارش در {countdown} ثانیه...
          </p>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════
//  پرداخت لغو شده
// ═══════════════════════════════════════
function CancelledResult({ orderId }) {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-8">
        {/* آیکون لغو */}
        <div className="flex justify-center mb-6">
          <div className="w-20 h-20 bg-yellow-100 rounded-full flex items-center justify-center">
            <svg
              className="w-12 h-12 text-yellow-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </div>
        </div>

        {/* عنوان */}
        <h1 className="text-2xl font-bold text-center text-gray-900 mb-2">
          پرداخت لغو شد
        </h1>
        
        <p className="text-center text-gray-600 mb-8">
          شما پرداخت را لغو کردید
        </p>

        {/* پیام راهنما */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6">
          <p className="text-sm text-yellow-800 text-center">
            سفارش شما همچنان در سیستم موجود است و می‌توانید دوباره اقدام به پرداخت کنید
          </p>
        </div>

        {/* دکمه‌ها */}
        <div className="space-y-3">
          {orderId && (
            <Link
              href={`/orders/${orderId}`}
              className="block w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-xl text-center transition-colors"
            >
              بازگشت به سفارش و پرداخت مجدد
            </Link>
          )}

          <Link
            href="/cart"
            className="block w-full bg-gray-100 hover:bg-gray-200 text-gray-900 font-medium py-3 px-4 rounded-xl text-center transition-colors"
          >
            بازگشت به سبد خرید
          </Link>

          <Link
            href="/"
            className="block w-full text-gray-600 hover:text-gray-900 font-medium py-3 px-4 text-center transition-colors"
          >
            بازگشت به صفحه اصلی
          </Link>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════
//  پرداخت ناموفق
// ═══════════════════════════════════════
function FailedResult({ orderId, message }) {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-8">
        {/* آیکون خطا */}
        <div className="flex justify-center mb-6">
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center">
            <svg
              className="w-12 h-12 text-red-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
        </div>

        {/* عنوان */}
        <h1 className="text-2xl font-bold text-center text-gray-900 mb-2">
          پرداخت ناموفق
        </h1>
        
        <p className="text-center text-gray-600 mb-8">
          {message ? decodeURIComponent(message) : "متأسفانه پرداخت شما با خطا مواجه شد"}
        </p>

        {/* پیام راهنما */}
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
          <p className="text-sm text-red-800 text-center">
            لطفاً دوباره تلاش کنید یا با پشتیبانی تماس بگیرید
          </p>
        </div>

        {/* دکمه‌ها */}
        <div className="space-y-3">
          {orderId && (
            <Link
              href={`/orders/${orderId}`}
              className="block w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-xl text-center transition-colors"
            >
              تلاش مجدد برای پرداخت
            </Link>
          )}

          <Link
            href="/support"
            className="block w-full bg-gray-100 hover:bg-gray-200 text-gray-900 font-medium py-3 px-4 rounded-xl text-center transition-colors"
          >
            تماس با پشتیبانی
          </Link>

          <Link
            href="/"
            className="block w-full text-gray-600 hover:text-gray-900 font-medium py-3 px-4 text-center transition-colors"
          >
            بازگشت به صفحه اصلی
          </Link>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════
//  خطای عمومی
// ═══════════════════════════════════════
function ErrorResult({ message }) {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-8">
        {/* آیکون خطا */}
        <div className="flex justify-center mb-6">
          <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center">
            <svg
              className="w-12 h-12 text-gray-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
        </div>

        {/* عنوان */}
        <h1 className="text-2xl font-bold text-center text-gray-900 mb-2">
          خطا در پردازش
        </h1>
        
        <p className="text-center text-gray-600 mb-8">
          {message ? decodeURIComponent(message) : "خطایی در پردازش درخواست شما رخ داد"}
        </p>

        {/* دکمه‌ها */}
        <div className="space-y-3">
          <Link
            href="/orders"
            className="block w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-xl text-center transition-colors"
          >
            مشاهده سفارشات
          </Link>

          <Link
            href="/support"
            className="block w-full bg-gray-100 hover:bg-gray-200 text-gray-900 font-medium py-3 px-4 rounded-xl text-center transition-colors"
          >
            تماس با پشتیبانی
          </Link>

          <Link
            href="/"
            className="block w-full text-gray-600 hover:text-gray-900 font-medium py-3 px-4 text-center transition-colors"
          >
            بازگشت به صفحه اصلی
          </Link>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════
//  حالت لودینگ
// ═══════════════════════════════════════
function LoadingState() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="inline-block w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-gray-600">در حال بارگذاری...</p>
      </div>
    </div>
  );
}
