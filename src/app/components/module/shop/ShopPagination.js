"use client";

import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { filterButtonClass } from "./shopFilterUtils";

function pageItems(current, total) {
  const numbers = [...new Set([
    1,
    current - 1,
    current,
    current + 1,
    total,
  ])]
    .filter((page) => page >= 1 && page <= total)
    .sort((a, b) => a - b);

  const result = [];

  numbers.forEach((page, index) => {
    const previous = numbers[index - 1];

    if (index > 0 && page - previous === 2) {
      result.push(previous + 1);
    } else if (index > 0 && page - previous > 2) {
      result.push(`gap-${previous}`);
    }

    result.push(page);
  });

  return result;
}

export default function ShopPagination({
  page = 1,
  totalPages = 1,
  onPageChange,
}) {
  const parsedTotal = Number(totalPages);

  if (!Number.isFinite(parsedTotal) || parsedTotal <= 1) return null;

  const total = Math.floor(parsedTotal);
  const parsedPage = Number(page);

  const current = Math.min(
    total,
    Math.max(1, Number.isFinite(parsedPage) ? Math.floor(parsedPage) : 1)
  );

  return (
    <nav
      dir="rtl"
      aria-label="صفحه‌بندی محصولات"
      className="flex flex-wrap items-center justify-center gap-2 pt-6"
    >
      <button
        type="button"
        disabled={current === 1}
        onClick={() => onPageChange(current - 1)}
        aria-label="صفحه قبلی"
        className={filterButtonClass}
      >
        <FiChevronRight aria-hidden="true" className="h-4 w-4" />
      </button>

      {pageItems(current, total).map((item) =>
        typeof item === "string" ? (
          <span key={item} aria-hidden="true" className="px-1 text-text-muted">
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            aria-label={`صفحه ${item.toLocaleString("fa-IR")}`}
            aria-current={item === current ? "page" : undefined}
            onClick={() => {
              if (item !== current) onPageChange(item);
            }}
            className={`
              grid h-10 min-w-10 place-items-center rounded-md
              border px-2 text-sm transition-colors
              focus-visible:outline-2 focus-visible:outline-offset-2
              focus-visible:outline-action
              ${
                item === current
                  ? "border-action bg-action text-white"
                  : "border-border bg-white text-text-muted hover:border-primary hover:text-action"
              }
            `}
          >
            {item.toLocaleString("fa-IR")}
          </button>
        )
      )}

      <button
        type="button"
        disabled={current === total}
        onClick={() => onPageChange(current + 1)}
        aria-label="صفحه بعدی"
        className={filterButtonClass}
      >
        <FiChevronLeft aria-hidden="true" className="h-4 w-4" />
      </button>
    </nav>
  );
}