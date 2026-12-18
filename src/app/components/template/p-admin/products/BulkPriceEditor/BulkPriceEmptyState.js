
"use client";

import {
  PackageSearch,
  RotateCcw,
} from "lucide-react";

export default function BulkPriceEmptyState({ onReset }) {
  return (
    <div
      dir="rtl"
      className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#cbd6e6] bg-white px-5 py-14 text-center sm:py-20"
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#eceff5] text-[#5b6e94]">
        <PackageSearch className="h-8 w-8" strokeWidth={1.5} />
      </div>

      <h3 className="mt-5 text-sm font-bold text-[#141414]">
        محصولی پیدا نشد
      </h3>

      <p className="mt-2 max-w-md text-xs leading-7 text-[#5b6e94]">
        با فیلترهای انتخاب‌شده محصولی برای ویرایش گروهی قیمت
        وجود ندارد. می‌توانید فیلترها را پاک کنید و دوباره
        جستجو کنید.
      </p>

      <button
        type="button"
        onClick={onReset}
        className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-[#141414] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#003CFF]"
      >
        <RotateCcw className="h-4 w-4" />
        حذف همه فیلترها
      </button>
    </div>
  );
}
