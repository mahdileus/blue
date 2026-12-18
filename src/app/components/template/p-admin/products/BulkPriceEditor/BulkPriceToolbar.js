
"use client";

import {
  BadgePercent,
  RefreshCw,
  Package,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

export default function BulkPriceToolbar({
  loading,
  saving,
  total,
  changedCount,
  hasChanges,
  onRefresh,
}) {
  return (
    <div
      dir="rtl"
      className="overflow-hidden rounded-2xl border border-[#ebe9f3] bg-white"
    >
      <div className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3 sm:gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#141414] text-white sm:h-12 sm:w-12">
            <BadgePercent className="h-6 w-6" strokeWidth={1.8} />
          </div>

          <div className="min-w-0">
            <h1 className="text-base font-bold text-[#141414] sm:text-lg">
              ویرایش انبوه قیمت محصولات
            </h1>

            <p className="mt-1.5 max-w-2xl text-[11px] leading-6 text-[#5b6e94] sm:text-xs">
              مدیریت سریع قیمت، درصد تخفیف، قیمت همکار و
              موجودی محصولات ساده و متغیر در یک صفحه.
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#ebe9f3] bg-[#f8f9fb] px-3 py-1.5 text-[11px] font-medium text-[#526582]">
                <Package className="h-3.5 w-3.5" />

                تعداد محصولات:

                <strong className="font-bold text-[#141414]">
                  {Number(total || 0).toLocaleString("fa-IR")}
                </strong>
              </span>

              <span
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-semibold ${
                  hasChanges
                    ? "border-[#c5d3e8] bg-[#e8eef7] text-[#003CFF]"
                    : "border-[#c9e6d6] bg-[#edf8f1] text-[#24734e]"
                }`}
              >
                {hasChanges ? (
                  <AlertCircle className="h-3.5 w-3.5" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                )}

                {hasChanges
                  ? `${Number(changedCount || 0).toLocaleString("fa-IR")} تغییر ذخیره‌نشده`
                  : "همه تغییرات ذخیره شده‌اند"}
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading || saving}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 self-start rounded-xl border border-[#ebe9f3] bg-white px-4 text-xs font-semibold text-[#4263ce] transition-colors hover:border-[#b8c7e0] hover:bg-[#eceff5] hover:text-[#141414] disabled:cursor-not-allowed disabled:opacity-50 lg:self-center"
        >
          <RefreshCw
            className={`h-4 w-4 ${
              loading ? "animate-spin" : ""
            }`}
          />

          {loading ? "در حال بروزرسانی..." : "بروزرسانی"}
        </button>
      </div>
    </div>
  );
}
