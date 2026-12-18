"use client";

import { FiSearch, FiPlus, FiRotateCcw } from "react-icons/fi";

const fieldClass =
  "h-10 rounded-2xl border border-border bg-white text-sm text-text " +
  "outline-none transition-colors focus:border-primary " +
  "focus-visible:ring-2 focus-visible:ring-primary " +
  "focus-visible:ring-offset-2";

const buttonClass =
  "inline-flex h-10 items-center justify-center gap-2 rounded-md " +
  "border border-border bg-white px-3 text-sm text-text " +
  "transition-colors hover:bg-light-gray " +
  "focus-visible:outline-none focus-visible:ring-2 " +
  "focus-visible:ring-primary focus-visible:ring-offset-2 " +
  "disabled:cursor-not-allowed disabled:opacity-40";

export default function TicketsToolbar({
  q,
  setQ,
  onSearch,
  status,
  setStatus,
  canReset,
  onReset,
  onNew,
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-border p-4 sm:p-5 xl:flex-row xl:items-center">
      <form
        role="search"
        onSubmit={onSearch}
        className="flex min-w-0 flex-1 gap-2"
      >
        <div className="relative min-w-0 flex-1">
          <FiSearch
            size={16}
            aria-hidden="true"
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-text-muted"
          />

          <input
            type="search"
            aria-label="جستجو در تیکت‌ها"
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder="جستجو در تیکت‌ها…"
            className={`${fieldClass} w-full pl-3 pr-9 placeholder:text-text-muted`}
          />
        </div>

        <button type="submit" className={buttonClass}>
          جستجو
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="فیلتر وضعیت تیکت"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className={`${fieldClass} min-w-0 flex-1 px-3 sm:w-44 sm:flex-none`}
        >
          <option value="">همه وضعیت‌ها</option>
          <option value="pending">در انتظار پاسخ</option>
          <option value="answered">پاسخ داده‌شده</option>
          <option value="closed">بسته‌شده</option>
        </select>

        <button
          type="button"
          onClick={onReset}
          disabled={!canReset}
          aria-label="پاک کردن فیلترها"
          title="پاک کردن فیلترها"
          className={`${buttonClass} w-10 shrink-0 px-0`}
        >
          <FiRotateCcw size={16} aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onNew}
          className="inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-action px-4 text-sm font-medium text-white transition-colors hover:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <FiPlus size={16} aria-hidden="true" />
          تیکت جدید
        </button>
      </div>
    </div>
  );
}