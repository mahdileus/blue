
"use client";

export default function BulkPriceSkeleton() {
  return (
    <div
      dir="rtl"
      role="status"
      aria-label="در حال بارگذاری محصولات"
      className="overflow-hidden rounded-2xl border border-[#ebe9f3] bg-white"
    >
      <div className="overflow-x-auto">
        <div className="min-w-[1700px]">
          <div className="grid grid-cols-[300px_110px_repeat(7,150px)_190px_150px] gap-3 border-b border-[#ebe9f3] bg-[#f8f9fb] px-4 py-4">
            {Array.from({ length: 11 }).map((_, index) => (
              <div
                key={index}
                className="h-4 animate-pulse rounded-md bg-[#e2e8f0]"
              />
            ))}
          </div>

          {Array.from({ length: 8 }).map((_, rowIndex) => (
            <div
              key={rowIndex}
              className="grid grid-cols-[300px_110px_repeat(7,150px)_190px_150px] items-center gap-3 border-b border-[#eceff5] px-4 py-4 last:border-b-0"
            >
              {Array.from({ length: 11 }).map((_, colIndex) => (
                <div
                  key={colIndex}
                  className={`animate-pulse rounded-lg bg-[#eceff5] ${
                    colIndex === 0
                      ? "h-12"
                      : colIndex === 9
                        ? "h-10"
                        : colIndex === 10
                          ? "h-12"
                          : "h-9"
                  }`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      <span className="sr-only">
        در حال دریافت اطلاعات محصولات...
      </span>
    </div>
  );
}
