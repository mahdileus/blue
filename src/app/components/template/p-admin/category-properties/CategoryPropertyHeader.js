
"use client";

import { Settings2, Plus } from "lucide-react";

export default function CategoryPropertyHeader({ onCreate }) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-[#ebe9f3] bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#141414] text-white">
          <Settings2 className="h-5 w-5" strokeWidth={1.8} />
        </div>

        <div>
          <h1 className="text-base font-bold text-[#141414] sm:text-lg">
            مدیریت ویژگی‌ها
          </h1>

          <p className="mt-1 text-xs leading-5 text-[#5b6e94]">
            تعریف و مدیریت ویژگی‌های محصولات و تنوع‌ها
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onCreate}
        className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#141414] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#003CFF]"
      >
        <Plus className="h-4 w-4" />
        ویژگی جدید
      </button>
    </div>
  );
}
