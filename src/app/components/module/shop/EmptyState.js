"use client";

import { FiSearch, FiRotateCcw } from "react-icons/fi";
import { filterButtonClass } from "./shopFilterUtils";

export default function EmptyState({ onReset }) {
  return (
    <div
      dir="rtl"
      className="px-4 py-10 text-center font-yekan-bakh sm:py-14"
    >
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-md bg-fourth text-action">
        <FiSearch
          aria-hidden="true"
          className="h-6 w-6"
          strokeWidth={1.6}
        />
      </span>

      <h3 className="mt-5 text-base font-bold text-text-dark sm:text-lg">
        محصولی پیدا نشد
      </h3>

      <p className="mx-auto mt-2 max-w-sm text-sm leading-7 text-text-muted">
        فیلترهای انتخاب‌شده را تغییر دهید یا عبارت دیگری جستجو کنید.
      </p>

      {typeof onReset === "function" && (
        <button
          type="button"
          onClick={onReset}
          className={`${filterButtonClass} mt-5`}
        >
          <FiRotateCcw aria-hidden="true" className="h-4 w-4" />
          پاک کردن فیلترها
        </button>
      )}
    </div>
  );
}