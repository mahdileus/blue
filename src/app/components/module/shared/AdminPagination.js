"use client";

import { useId } from "react";
import styles from "./AdminPagination.module.css";

const formatter = new Intl.NumberFormat("fa-IR");

function positiveInteger(value, fallback = 1) {
  const parsed = Number(value);

  return Number.isFinite(parsed) && parsed > 0
    ? Math.floor(parsed)
    : fallback;
}

export default function AdminPagination({
  page = 1,
  pages = 1,
  total = null,
  limit = 10,
  disabled = false,
  onPage,
  onLimit,
  totalLabel = "نتیجه",
}) {
  const selectId = useId();

  const totalPages = positiveInteger(pages);
  const currentPage = Math.min(
    positiveInteger(page),
    totalPages
  );

  const hasTotal =
    total !== null &&
    total !== undefined &&
    Number.isFinite(Number(total)) &&
    Number(total) >= 0;

  const maxVisible = 5;

  let start = Math.max(currentPage - 2, 1);
  const end = Math.min(start + maxVisible - 1, totalPages);

  if (end - start < maxVisible - 1) {
    start = Math.max(end - maxVisible + 1, 1);
  }

  const visiblePages = Array.from(
    { length: end - start + 1 },
    (_, index) => start + index
  );

  function changePage(nextPage) {
    if (
      disabled ||
      nextPage === currentPage ||
      nextPage < 1 ||
      nextPage > totalPages
    ) {
      return;
    }

    onPage?.(nextPage);
  }

  function renderPage(pageNumber) {
    const active = pageNumber === currentPage;

    return (
      <button
        key={pageNumber}
        type="button"
        disabled={disabled}
        aria-label={`صفحه ${formatter.format(pageNumber)}`}
        aria-current={active ? "page" : undefined}
        onClick={() => changePage(pageNumber)}
        className={`${styles.button} ${styles.pageButton} ${
          active ? styles.active : ""
        }`}
      >
        {formatter.format(pageNumber)}

        {active && (
          <span
            aria-hidden="true"
            className={styles.activeDot}
          />
        )}
      </button>
    );
  }

  return (
    <footer
      dir="rtl"
      className={styles.root}
      aria-busy={disabled}
    >
      <div className={styles.summary}>
        <span>
          صفحه{" "}
          <strong>{formatter.format(currentPage)}</strong>
          {" "}از{" "}
          <strong>{formatter.format(totalPages)}</strong>
        </span>

        {hasTotal && (
          <>
            <span
              aria-hidden="true"
              className={styles.separator}
            />

            <span>
              <strong>{formatter.format(Number(total))}</strong>
              {" "}{totalLabel}
            </span>
          </>
        )}
      </div>

      {totalPages > 1 && (
        <nav
          aria-label="صفحه‌بندی"
          className={styles.navigation}
        >
          <button
            type="button"
            disabled={disabled || currentPage <= 1}
            onClick={() => changePage(currentPage - 1)}
            className={styles.button}
          >
            <Chevron direction="right" />
            قبلی
          </button>

          {start > 1 && (
            <>
              {renderPage(1)}

              {start > 2 && (
                <span
                  aria-hidden="true"
                  className={styles.ellipsis}
                >
                  …
                </span>
              )}
            </>
          )}

          {visiblePages.map(renderPage)}

          {end < totalPages && (
            <>
              {end < totalPages - 1 && (
                <span
                  aria-hidden="true"
                  className={styles.ellipsis}
                >
                  …
                </span>
              )}

              {renderPage(totalPages)}
            </>
          )}

          <button
            type="button"
            disabled={disabled || currentPage >= totalPages}
            onClick={() => changePage(currentPage + 1)}
            className={styles.button}
          >
            بعدی
            <Chevron direction="left" />
          </button>
        </nav>
      )}

      {onLimit && (
        <label
          htmlFor={selectId}
          className={styles.sizeLabel}
        >
          تعداد در هر صفحه:

          <span className={styles.selectWrap}>
            <select
              id={selectId}
              value={String(limit)}
              disabled={disabled}
              onChange={(event) => {
                if (!disabled) onLimit(event.target.value);
              }}
              className={styles.select}
            >
              {[10, 20, 50, 100].map((value) => (
                <option key={value} value={value}>
                  {formatter.format(value)}
                </option>
              ))}
            </select>

            <svg
              aria-hidden="true"
              className={styles.selectArrow}
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </span>
        </label>
      )}
    </footer>
  );
}

function Chevron({ direction }) {
  return (
    <svg
      aria-hidden="true"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        d={
          direction === "right"
            ? "m9 6 6 6-6 6"
            : "m15 6-6 6 6 6"
        }
      />
    </svg>
  );
}