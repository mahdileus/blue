"use client";

import { useEffect, useRef } from "react";

export default function AddressDialog({
  open,
  onClose,
  busy = false,
  labelledBy,
  describedBy,
  className = "max-w-2xl",
  children,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    if (!open) return;

    const dialog = dialogRef.current;
    if (!dialog) return;

    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;

    dialog.showModal();
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;

      if (dialog.open) dialog.close();

      if (
        previousFocus instanceof HTMLElement &&
        previousFocus.isConnected
      ) {
        previousFocus.focus();
      }
    };
  }, [open]);

  if (!open) return null;

  function close() {
    if (!busy) onClose?.();
  }

  return (
    <dialog
      ref={dialogRef}
      dir="rtl"
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      aria-busy={busy}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;

        const rect = event.currentTarget.getBoundingClientRect();

        const outside =
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom;

        if (outside) close();
      }}
      className={`
        fixed inset-0 m-auto max-h-[90dvh]
        w-[calc(100%_-_2rem)] overflow-y-auto
        rounded-lg border border-border bg-white p-0
        font-yekan-bakh text-text backdrop:bg-black/40
        ${className}
      `}
    >
      {children}
    </dialog>
  );
}