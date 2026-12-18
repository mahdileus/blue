
"use client";

import {
  AlertTriangle,
  RefreshCw,
} from "lucide-react";

export default function BulkPriceErrorState({
  message,
  onRetry,
}) {
  return (
    <div
      dir="rtl"
      role="alert"
      className="flex flex-col items-center justify-center rounded-2xl border border-[#f0d5d8] bg-white px-5 py-12 text-center sm:py-16"
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#fff1f2] text-[#c74755]">
        <AlertTriangle
          className="h-8 w-8"
          strokeWidth={1.5}
        />
      </div>

      <h3 className="mt-5 text-sm font-bold text-[#141414]">
        خطا در دریافت اطلاعات
      </h3>

      <p className="mt-2 max-w-md text-xs leading-7 text-[#a23d4b]">
        {message || "مشکلی در دریافت محصولات رخ داده است."}
      </p>

      <button
        type="button"
        onClick={onRetry}
        className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-[#141414] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#003CFF]"
      >
        <RefreshCw className="h-4 w-4" />
        تلاش دوباره
      </button>
    </div>
  );
}
