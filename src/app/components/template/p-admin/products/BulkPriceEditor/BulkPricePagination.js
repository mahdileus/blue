
"use client";

import {
  ChevronRight,
  ChevronLeft,
  ListFilter,
} from "lucide-react";

const numberFormatter = new Intl.NumberFormat("fa-IR");

export default function BulkPricePagination({
  pagination,
  loading,
  onPageChange,
  onLimitChange,
}) {
  const page = Number(pagination?.page || 1);
  const totalPages = Math.max(
    Number(pagination?.totalPages || 1),
    1
  );
  const total = Number(pagination?.total || 0);
  const limit = Number(pagination?.limit || 50);

  const canPrev = page > 1 && !loading;
  const canNext = page < totalPages && !loading;

  const navigationClass =
    "inline-flex h-9 items-center justify-center gap-1.5 " +
    "rounded-xl border border-[#ebe9f3] bg-white px-3 " +
    "text-[11px] font-semibold text-[#4263ce] " +
    "transition-colors hover:bg-[#eceff5] " +
    "disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div
      dir="rtl"
      className="flex flex-col gap-4 rounded-2xl border border-[#ebe9f3] bg-white px-4 py-4 sm:px-5 xl:flex-row xl:items-center xl:justify-between"
    >
      <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#5b6e94]">
        <span>صفحه</span>

        <strong className="text-[#003CFF]">
          {numberFormatter.format(page)}
        </strong>

        <span>از</span>

        <strong className="text-[#4263ce]">
          {numberFormatter.format(totalPages)}
        </strong>

        <span className="mx-1 h-3 w-px bg-[#ebe9f3]" />

        <span>مجموع</span>

        <strong className="text-[#141414]">
          {numberFormatter.format(total)}
        </strong>

        <span>محصول</span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-2">
          <ListFilter className="h-4 w-4 text-[#6a6663]" />

          <span className="whitespace-nowrap text-[11px] text-[#5b6e94]">
            تعداد نمایش:
          </span>

          <select
            value={limit}
            disabled={loading}
            onChange={(event) =>
              onLimitChange(Number(event.target.value))
            }
            className="h-9 cursor-pointer rounded-xl border border-[#ebe9f3] bg-[#f8f9fb] px-2.5 text-[11px] font-semibold text-[#4263ce] outline-none focus:border-[#003CFF] focus:ring-2 focus:ring-[#003CFF]/10 disabled:opacity-50"
          >
            {[20, 50, 100, 200].map((item) => (
              <option key={item} value={item}>
                {numberFormatter.format(item)} عدد
              </option>
            ))}
          </select>
        </div>

        <span className="mx-1 hidden h-5 w-px bg-[#ebe9f3] sm:block" />

        <button
          type="button"
          disabled={!canPrev}
          onClick={() => onPageChange(page - 1)}
          className={navigationClass}
        >
          <ChevronRight className="h-4 w-4" />
          قبلی
        </button>

        <button
          type="button"
          disabled={!canNext}
          onClick={() => onPageChange(page + 1)}
          className={`${navigationClass} border-[#141414] bg-[#141414] text-white hover:bg-[#003CFF]`}
        >
          بعدی
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
