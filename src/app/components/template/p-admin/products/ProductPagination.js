
"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import ProductPageSizeSelector from "./ProductPageSizeSelector";

const numberFormatter = new Intl.NumberFormat("fa-IR");

const BASE_BUTTON =
  "inline-flex h-9 shrink-0 items-center justify-center " +
  "rounded-lg border text-xs font-semibold " +
  "transition-colors focus-visible:outline-none " +
  "focus-visible:ring-2 focus-visible:ring-[#003cff]";

const NORMAL_BUTTON =
  `${BASE_BUTTON} border-[#ebe9f3] bg-white text-[#4263ce] ` +
  "hover:border-[#b9c9e1] hover:bg-[#eceff5]";

const DISABLED_BUTTON =
  "inline-flex h-9 shrink-0 items-center justify-center " +
  "rounded-lg border border-[#e5eaf2] bg-[#f8f9fb] " +
  "px-3 text-xs font-medium text-[#a0aabd]";

export default function ProductPagination({ pagination }) {
  const searchParams = useSearchParams();

  const currentPage = Math.max(
    Number(pagination?.page || 1),
    1
  );

  const totalPages = Math.max(
    Number(pagination?.pages || 1),
    1
  );

  const total = Math.max(
    Number(pagination?.total || 0),
    0
  );

  const limit = Number(pagination?.limit || 10);

  if (totalPages <= 1 && total === 0) {
    return null;
  }

  const buildPageUrl = (pageNumber) => {
    const params = new URLSearchParams(
      searchParams.toString()
    );

    params.set("page", String(pageNumber));

    return `?${params.toString()}`;
  };

  const getPages = () => {
    const maxVisible = 5;

    let start = Math.max(currentPage - 2, 1);

    const end = Math.min(
      start + maxVisible - 1,
      totalPages
    );

    if (end - start < maxVisible - 1) {
      start = Math.max(
        end - maxVisible + 1,
        1
      );
    }

    return Array.from(
      { length: end - start + 1 },
      (_, index) => start + index
    );
  };

  const visiblePages = getPages();

  const renderPage = (page) => {
    const active = page === currentPage;

    return (
      <Link
        key={page}
        href={buildPageUrl(page)}
        aria-label={`صفحه ${numberFormatter.format(page)}`}
        aria-current={active ? "page" : undefined}
        className={
          active
            ? `${BASE_BUTTON} min-w-9 border-[#003CFF] bg-[#003CFF] px-2 text-white`
            : `${NORMAL_BUTTON} min-w-9 px-2`
        }
      >
        {numberFormatter.format(page)}
      </Link>
    );
  };

  return (
    <div
      dir="rtl"
      className="border-t border-[#ebe9f3] bg-[#f8f9fb] px-4 py-4 sm:px-5"
    >
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        {/* Information */}
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#5b6e94]">
          <span>
            صفحه{" "}
            <strong className="text-[#003CFF]">
              {numberFormatter.format(currentPage)}
            </strong>
            {" "}از{" "}
            <strong className="text-[#4263ce]">
              {numberFormatter.format(totalPages)}
            </strong>
          </span>

          {total > 0 && (
            <>
              <span className="h-3 w-px bg-[#ebe9f3]" />

              <span>
                <strong className="text-[#141414]">
                  {numberFormatter.format(total)}
                </strong>
                {" "}محصول
              </span>
            </>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <nav
            aria-label="صفحه‌بندی محصولات"
            className="flex flex-wrap items-center gap-1.5"
          >
            {currentPage > 1 ? (
              <Link
                href={buildPageUrl(currentPage - 1)}
                rel="prev"
                className={`${NORMAL_BUTTON} gap-1 px-3`}
              >
                <ChevronRight className="h-3.5 w-3.5" />
                قبلی
              </Link>
            ) : (
              <span
                aria-disabled="true"
                className={`${DISABLED_BUTTON} gap-1`}
              >
                <ChevronRight className="h-3.5 w-3.5" />
                قبلی
              </span>
            )}

            {visiblePages[0] > 1 && (
              <>
                {renderPage(1)}

                {visiblePages[0] > 2 && (
                  <span className="px-1 text-[#6a6663]">
                    …
                  </span>
                )}
              </>
            )}

            {visiblePages.map(renderPage)}

            {visiblePages[visiblePages.length - 1] <
              totalPages && (
              <>
                {visiblePages[visiblePages.length - 1] <
                  totalPages - 1 && (
                  <span className="px-1 text-[#6a6663]">
                    …
                  </span>
                )}

                {renderPage(totalPages)}
              </>
            )}

            {currentPage < totalPages ? (
              <Link
                href={buildPageUrl(currentPage + 1)}
                rel="next"
                className={`${NORMAL_BUTTON} gap-1 px-3`}
              >
                بعدی
                <ChevronLeft className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <span
                aria-disabled="true"
                className={`${DISABLED_BUTTON} gap-1`}
              >
                بعدی
                <ChevronLeft className="h-3.5 w-3.5" />
              </span>
            )}
          </nav>
        )}

        {/* Page size */}
        <ProductPageSizeSelector value={limit} />
      </div>
    </div>
  );
}
