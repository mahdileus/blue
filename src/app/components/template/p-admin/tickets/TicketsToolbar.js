"use client";

import { Search, ChevronDown, RotateCcw } from "lucide-react";

const fieldClass =
  "h-10 w-full rounded-lg border border-[#d8e0ee] bg-white " +
  "text-xs text-[#4263ce] outline-none transition-colors " +
  "hover:border-[#b8c7e0] focus-visible:ring-2 " +
  "focus-visible:ring-[#003cff] focus-visible:ring-offset-2";

export default function TicketsToolbar({
  q,
  setQ,
  status,
  setStatus,
  priority,
  setPriority,
  onReset,
}) {
  const hasFilters = Boolean(q || status || priority);

  return (
    <div className="flex flex-col gap-3 border-b border-[#e5eaf2] bg-[#f8f9fb] p-4 sm:flex-row sm:flex-wrap sm:items-center sm:px-5">
      <div className="relative min-w-0 flex-1 sm:min-w-[220px]">
        <Search
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6a6663]"
          aria-hidden="true"
        />

        <input
          type="search"
          aria-label="جستجوی تیکت"
          placeholder="جستجو در عنوان یا متن تیکت…"
          value={q}
          onChange={(event) => setQ(event.target.value)}
          className={`${fieldClass} pl-3 pr-9 placeholder:text-[#95a0b4]`}
        />
      </div>

      <div className="relative sm:w-[160px]">
        <select
          aria-label="وضعیت تیکت"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className={`${fieldClass} appearance-none pl-8 pr-3`}
        >
          <option value="">همه وضعیت‌ها</option>
          <option value="pending">در انتظار پاسخ</option>
          <option value="answered">پاسخ داده‌شده</option>
          <option value="closed">بسته‌شده</option>
        </select>

        <ChevronDown
          className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5b6e94]"
          aria-hidden="true"
        />
      </div>

      <div className="relative sm:w-[150px]">
        <select
          aria-label="اولویت تیکت"
          value={priority}
          onChange={(event) => setPriority(event.target.value)}
          className={`${fieldClass} appearance-none pl-8 pr-3`}
        >
          <option value="">همه اولویت‌ها</option>
          <option value="low">کم</option>
          <option value="medium">متوسط</option>
          <option value="high">زیاد</option>
        </select>

        <ChevronDown
          className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5b6e94]"
          aria-hidden="true"
        />
      </div>

      <button
        type="button"
        onClick={onReset}
        disabled={!hasFilters}
        className="inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#d8e0ee] bg-white px-3 text-xs text-[#526582] transition-colors enabled:hover:bg-[#e8eef7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003cff] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        پاک‌کردن فیلترها
      </button>
    </div>
  );
}