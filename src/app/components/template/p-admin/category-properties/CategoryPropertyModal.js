
"use client";

import { useEffect, useId } from "react";
import { X } from "lucide-react";

export default function CategoryPropertyModal({
  isOpen,
  onClose,
  title,
  children,
}) {
  const titleId = useId();

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;

    const handleEsc = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleEsc);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEsc);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-[999] flex items-center justify-center p-3 sm:p-5"
    >
      <div
        className="absolute inset-0 bg-[#141414]/45 backdrop-blur-[3px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#ebe9f3] bg-white shadow-2xl"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#eceff5] px-5 py-4 sm:px-6">
          <div>
            <h2
              id={titleId}
              className="text-base font-bold text-[#141414]"
            >
              {title}
            </h2>

            <p className="mt-1 text-[11px] text-[#6a6663]">
              اطلاعات ویژگی محصول را تکمیل کنید.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پنجره"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#ebe9f3] text-[#5b6e94] transition-colors hover:bg-[#eceff5] hover:text-[#141414]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 overflow-y-auto px-5 py-5 sm:px-6">
          {children}
        </div>
      </div>
    </div>
  );
}
