
"use client";

import { Search, X } from "lucide-react";

export default function CategoryPropertyToolbar({
  search,
  onChangeSearch,
}) {
  return (
    <div className="rounded-2xl border border-[#ebe9f3] bg-white p-4">
      <div className="relative">
        <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6a6663]" />

        <input
          type="search"
          value={search}
          onChange={(e) => onChangeSearch(e.target.value)}
          placeholder="جستجو بر اساس نام ویژگی، نامک، دسته‌بندی..."
          aria-label="جستجو در ویژگی‌ها"
          className="h-11 w-full rounded-xl border border-[#ebe9f3] bg-[#f8f9fb] pr-10 pl-10 text-xs text-[#141414] outline-none transition-colors placeholder:text-[#a0aabd] focus:border-[#9db2d3] focus:bg-white focus:ring-2 focus:ring-[#e8eef7]"
        />

        {search && (
          <button
            type="button"
            onClick={() => onChangeSearch("")}
            aria-label="پاک کردن جستجو"
            className="absolute left-3 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-[#6a6663] hover:bg-[#eceff5] hover:text-[#141414]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
