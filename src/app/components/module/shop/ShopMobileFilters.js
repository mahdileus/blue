"use client";

import { useEffect, useId, useRef } from "react";
import { FiFilter, FiX } from "react-icons/fi";
import ShopSidebarFilters from "./ShopSidebarFilters";

export default function ShopMobileFilters({
  open = false,
  onClose,
  filters = {},
  data = {},
  updateFilter,
  resetFilters,
}) {
  const dialogRef = useRef(null);
  const closeRef = useRef(onClose);
  const titleId = useId();

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;

    const dialog = dialogRef.current;
    if (!dialog) return;

    const media = window.matchMedia("(min-width: 1024px)");

    if (media.matches) {
      closeRef.current?.();
      return;
    }

    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;

    dialog.showModal();
    document.body.style.overflow = "hidden";

    const handleResize = (event) => {
      if (event.matches) closeRef.current?.();
    };

    media.addEventListener("change", handleResize);

    return () => {
      media.removeEventListener("change", handleResize);
      document.body.style.overflow = previousOverflow;

      if (dialog.open) dialog.close();

      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus();
      }
    };
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      dir="rtl"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose?.();
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;

        const rect = event.currentTarget.getBoundingClientRect();
        const outside =
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom;

        if (outside) onClose?.();
      }}
      className="
        fixed inset-x-0 bottom-0 top-auto m-0 mx-auto
        max-h-[90dvh] w-full max-w-lg overflow-hidden
        rounded-t-xl border border-border bg-white p-0
        font-yekan-bakh text-text backdrop:bg-black/40
      "
    >
      <div className="flex max-h-[90dvh] flex-col">
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <FiFilter
              aria-hidden="true"
              className="h-4 w-4 text-action"
            />
            <h2 id={titleId} className="text-sm font-bold text-text-dark">
              فیلتر محصولات
            </h2>
          </div>

          <button
            type="button"
            autoFocus
            onClick={onClose}
            aria-label="بستن فیلترها"
            className="
              grid h-10 w-10 place-items-center rounded-md
              border border-border text-text-muted
              hover:text-action focus-visible:outline-2
              focus-visible:outline-action
            "
          >
            <FiX aria-hidden="true" className="h-5 w-5" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <ShopSidebarFilters
            data={data}
            filters={filters}
            updateFilter={updateFilter}
            resetFilters={resetFilters}
          />
        </div>

        <footer className="shrink-0 border-t border-border bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={onClose}
            className="
              min-h-11 w-full rounded-full bg-action px-4 py-3
              text-sm font-semibold text-white transition-opacity
              hover:opacity-90 focus-visible:outline-2
              focus-visible:outline-offset-2 focus-visible:outline-action
            "
          >
            مشاهده نتایج
          </button>
        </footer>
      </div>
    </dialog>
  );
}