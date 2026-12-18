
"use client";

import {
  Search,
  X,
} from "lucide-react";

export default function ProductSearch({
  search,
  setSearch,
  onSubmit,
}) {
  return (
    <form
      dir="rtl"
      onSubmit={onSubmit}
      role="search"
      className="min-w-0 flex-1"
    >
      <div className="relative">
        <Search
          className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8495b3]"
          aria-hidden="true"
        />

        <input
          type="search"
          value={search}
          onChange={(event) =>
            setSearch(event.target.value)
          }
          placeholder="جستجوی محصول..."
          aria-label="جستجوی محصولات"
          className="
            h-10 w-full min-w-0 rounded-xl
            border border-[#ebe9f3] bg-[#f8f9fb]
            pr-10 pl-10 text-xs text-[#141414]
            outline-none transition-colors
            placeholder:text-[#a0aabd]
            focus:border-[#003CFF]
            focus:bg-white
            focus:ring-2
            focus:ring-[#003CFF]/10
          "
        />

        {search && (
          <button
            type="button"
            onClick={() => setSearch("")}
            title="پاک کردن جستجو"
            aria-label="پاک کردن جستجو"
            className="absolute left-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-[#6a6663] transition-colors hover:bg-[#eceff5] hover:text-[#141414]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </form>
  );
}
