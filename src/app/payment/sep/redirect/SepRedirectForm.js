"use client";

import { useEffect, useRef } from "react";

const SEP_PAYMENT_URL = "https://sep.shaparak.ir/OnlinePG/OnlinePG";

export default function SepRedirectForm({ token }) {
  const formRef = useRef(null);

  useEffect(() => {
    formRef.current?.requestSubmit();
  }, []);

  if (!token) {
    return (
      <main dir="rtl" className="flex min-h-screen items-center justify-center p-6 font-yekan-bakh">
        <p className="rounded-md border border-rose-200 bg-white p-5 text-sm text-rose-700">
          توکن پرداخت معتبر نیست. به سفارش خود برگردید و دوباره تلاش کنید.
        </p>
      </main>
    );
  }

  return (
    <main dir="rtl" className="flex min-h-screen items-center justify-center bg-light-gray p-6 font-yekan-bakh">
      <div className="w-full max-w-md rounded-md border border-border bg-white p-7 text-center shadow-sm">
        <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-border border-t-action" />
        <h1 className="text-base font-bold text-text-dark">در حال انتقال به درگاه سپ</h1>
        <p className="mt-2 text-sm leading-7 text-text-muted">
          لطفاً صفحه را نبندید. در صورت منتقل نشدن خودکار، دکمه زیر را انتخاب کنید.
        </p>
        <form ref={formRef} action={SEP_PAYMENT_URL} method="POST" className="mt-5">
          <input type="hidden" name="Token" value={token} />
          <button type="submit" className="min-h-11 rounded-sm bg-action px-5 py-2.5 text-sm font-semibold text-white">
            انتقال به درگاه پرداخت
          </button>
        </form>
      </div>
    </main>
  );
}
