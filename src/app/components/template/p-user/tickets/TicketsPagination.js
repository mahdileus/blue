"use client";

import { FiChevronLeft, FiChevronRight } from "react-icons/fi";

const buttonClass =
  "inline-flex h-9 items-center justify-center gap-1 rounded-md " +
  "border border-border bg-white px-3 text-xs font-medium text-text " +
  "transition-colors enabled:hover:bg-light-gray " +
  "focus-visible:outline-none focus-visible:ring-2 " +
  "focus-visible:ring-primary focus-visible:ring-offset-2 " +
  "disabled:cursor-not-allowed disabled:opacity-40";

export default function TicketsPagination({
  page,
  pages,
  total,
  limit,
  disabled = false,
  onPageChange,
  onLimitChange,
}) {
  const start = total > 0 ? (page - 1) * limit + 1 : 0;
  const end = Math.min(page * limit, total);

  const format = (value) => Number(value).toLocaleString("fa-IR");

  return (
    <div className="flex flex-col gap-4 border-t border-border p-4 sm:p-5 xl:flex-row xl:items-center xl:justify-between">
      <p className="text-xs leading-6 text-text-muted">
        {total > 0
          ? `نمایش ${format(start)} تا ${format(end)} از ${format(total)} تیکت`
          : "بدون تیکت"}
      </p>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <label className="flex items-center gap-2 text-xs text-text-muted">
          تعداد در صفحه

          <select
            value={limit}
            disabled={disabled}
            onChange={(event) => onLimitChange(Number(event.target.value))}
            className="h-9 rounded-2xl border border-border bg-white px-2 text-text outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
          >
            {[10, 20, 50].map((value) => (
              <option key={value} value={value}>
                {format(value)}
              </option>
            ))}
          </select>
        </label>

        {pages > 1 && (
          <nav
            aria-label="صفحه‌بندی تیکت‌ها"
            className="flex items-center gap-2"
          >
            <button
              type="button"
              disabled={disabled || page <= 1}
              onClick={() => onPageChange(page - 1)}
              className={buttonClass}
            >
              <FiChevronRight size={15} aria-hidden="true" />
              قبلی
            </button>

            <span
              aria-current="page"
              className="px-1 text-xs text-text-muted"
            >
              {format(page)} از {format(pages)}
            </span>

            <button
              type="button"
              disabled={disabled || page >= pages}
              onClick={() => onPageChange(page + 1)}
              className={buttonClass}
            >
              بعدی
              <FiChevronLeft size={15} aria-hidden="true" />
            </button>
          </nav>
        )}
      </div>
    </div>
  );
}