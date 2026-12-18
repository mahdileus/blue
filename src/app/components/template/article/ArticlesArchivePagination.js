import Link from "next/link";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";

import { buildArticlesUrl } from "./articleUtils";

export default function ArticlesArchivePagination({
  currentPage,
  totalPages,
  activeFilters = {},
}) {
  if (totalPages <= 1) return null;

  const numbers = [
    ...new Set(
      [
        1,
        currentPage - 1,
        currentPage,
        currentPage + 1,
        totalPages,
      ].filter((page) => page >= 1 && page <= totalPages)
    ),
  ].sort((a, b) => a - b);

  const entries = [];

  numbers.forEach((page, index) => {
    if (index > 0) {
      const previous = numbers[index - 1];
      const gap = page - previous;

      if (gap === 2) entries.push(previous + 1);
      else if (gap > 2) entries.push(`gap-${page}`);
    }

    entries.push(page);
  });

  const baseClass = `
    inline-flex h-10 min-w-10 items-center justify-center
    rounded-sm border px-3 text-xs
    transition-colors
    focus-visible:outline-2 focus-visible:outline-offset-2
    focus-visible:outline-action
  `;

  return (
    <nav aria-label="صفحه‌بندی مقالات">
      <ul className="flex flex-wrap items-center justify-center gap-2">
        {currentPage > 1 && (
          <li>
            <Link
              href={buildArticlesUrl(activeFilters, currentPage - 1)}
              aria-label="صفحه قبلی"
              rel="prev"
              className={`${baseClass} border-border bg-white text-text-muted hover:border-action hover:text-action`}
            >
              <FiChevronRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </li>
        )}

        {entries.map((entry) => (
          <li key={entry}>
            {typeof entry === "string" ? (
              <span aria-hidden="true" className="px-1 text-text-muted">
                …
              </span>
            ) : (
              <Link
                href={buildArticlesUrl(activeFilters, entry)}
                aria-label={`صفحه ${entry.toLocaleString("fa-IR")}`}
                aria-current={entry === currentPage ? "page" : undefined}
                className={`
                  ${baseClass}
                  ${
                    entry === currentPage
                      ? "border-action bg-action text-white"
                      : "border-border bg-white text-text-muted hover:border-action hover:text-action"
                  }
                `}
              >
                {entry.toLocaleString("fa-IR")}
              </Link>
            )}
          </li>
        ))}

        {currentPage < totalPages && (
          <li>
            <Link
              href={buildArticlesUrl(activeFilters, currentPage + 1)}
              aria-label="صفحه بعدی"
              rel="next"
              className={`${baseClass} border-border bg-white text-text-muted hover:border-action hover:text-action`}
            >
              <FiChevronLeft aria-hidden="true" className="h-4 w-4" />
            </Link>
          </li>
        )}
      </ul>
    </nav>
  );
}