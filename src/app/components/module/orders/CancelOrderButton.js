"use client";

import { useEffect, useId, useRef, useState } from "react";
import { FiXCircle } from "react-icons/fi";

import { cancelMyOrder } from "@/lib/api/orders";
import { normalizeStatus, orderButtonClass } from "./orderDetailsUtils";

export default function CancelOrderButton({
  orderId,
  onCancelled,
  orderStatus,
  paymentStatus,
  disabled = false,
  onBeforeCancel,
  onAfterCancel,
  onBusyChange,
}) {
  const id = useId();
  const dialogRef = useRef(null);
  const triggerRef = useRef(null);
  const lockRef = useRef(false);

  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const status = normalizeStatus(orderStatus);
  const payment = normalizeStatus(paymentStatus);

  const canCancel =
    Boolean(orderId) &&
    ["pending", "processing"].includes(status) &&
    payment !== "paid";

  useEffect(() => {
    if (!open || !canCancel) return;

    const dialog = dialogRef.current;
    if (!dialog) return;

    const previousOverflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";

    return () => {
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousOverflow;
      triggerRef.current?.focus();
    };
  }, [open, canCancel]);

  function close() {
    if (!lockRef.current) setOpen(false);
  }

  async function handleCancel(event) {
    event.preventDefault();

    if (lockRef.current || disabled || !canCancel) return;

    if (onBeforeCancel?.() === false) {
      setError("لطفاً تا پایان عملیات فعلی صبر کنید.");
      return;
    }

    lockRef.current = true;
    setLoading(true);
    onBusyChange?.(true);
    setError("");

    try {
      const data = await cancelMyOrder(orderId, {
        reason: reason.trim(),
      });

      if (data?.success === false) {
        throw new Error(data.message || "لغو سفارش انجام نشد.");
      }

      setOpen(false);
      onCancelled?.(data?.order);
    } catch (requestError) {
      setError(requestError?.message || "لغو سفارش انجام نشد.");
    } finally {
      lockRef.current = false;
      setLoading(false);
      onBusyChange?.(false);
      onAfterCancel?.();
    }
  }

  if (!canCancel) return null;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled || loading}
        aria-haspopup="dialog"
        onClick={() => {
          setReason("");
          setError("");
          setOpen(true);
        }}
        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-rose-200 bg-white px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-rose-700 disabled:opacity-50"
      >
        <FiXCircle aria-hidden="true" className="h-4 w-4" />
        لغو سفارش
      </button>

      {open && (
        <dialog
          ref={dialogRef}
          dir="rtl"
          aria-labelledby={`${id}-title`}
          onCancel={(event) => {
            event.preventDefault();
            close();
          }}
          className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-md overflow-y-auto rounded-lg border border-border bg-white p-5 font-yekan-bakh backdrop:bg-black/40"
        >
          <h2 id={`${id}-title`} className="text-base font-bold text-text-dark">
            تأیید لغو سفارش
          </h2>

          <p className="mt-2 text-sm leading-7 text-text-muted">
            برای لغو این سفارش، دکمه تأیید را انتخاب کنید.
          </p>

          <form onSubmit={handleCancel} aria-busy={loading}>
            <label
              htmlFor={`${id}-reason`}
              className="mb-2 mt-4 block text-xs text-text-dark"
            >
              دلیل لغو، اختیاری
            </label>

            <textarea
              id={`${id}-reason`}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              disabled={loading}
              rows={3}
              className="w-full resize-y rounded-md border border-border px-3 py-2 text-sm leading-7 text-text-dark outline-none focus:border-action focus:ring-2 focus:ring-action/10 disabled:opacity-60"
            />

            {error && (
              <p role="alert" className="mt-3 text-xs leading-7 text-rose-700">
                {error}
              </p>
            )}

            <div className="mt-5 flex justify-end gap-2 border-t border-border pt-4">
              <button
                autoFocus
                type="button"
                disabled={loading}
                onClick={close}
                className={orderButtonClass}
              >
                انصراف
              </button>

              <button
                type="submit"
                disabled={loading || disabled}
                className="min-h-10 rounded-md bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700 disabled:opacity-50"
              >
                {loading ? "در حال لغو…" : "تأیید لغو"}
              </button>
            </div>
          </form>
        </dialog>
      )}
    </>
  );
}