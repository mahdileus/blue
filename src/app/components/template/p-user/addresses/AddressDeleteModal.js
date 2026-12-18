"use client";

import { useId, useRef, useState } from "react";
import { FiTrash2 } from "react-icons/fi";

import AddressDialog from "./AddressDialog";

import {
  addressButtonClass,
  getErrorMessage,
} from "./addressUi";

export default function AddressDeleteModal({
  open,
  onClose,
  onConfirm,
  isSubmitting = false,
  address,
}) {
  const id = useId();
  const submitLock = useRef(false);

  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const busy = pending || isSubmitting;

  function handleClose() {
    if (submitLock.current || busy) return;
    onClose?.();
  }

  async function handleConfirm() {
    if (submitLock.current || busy) return;

    submitLock.current = true;
    setPending(true);
    setError("");

    try {
      await onConfirm();
    } catch (requestError) {
      setError(
        getErrorMessage(
          requestError,
          "حذف آدرس انجام نشد. دوباره تلاش کنید."
        )
      );
    } finally {
      submitLock.current = false;
      setPending(false);
    }
  }

  return (
    <AddressDialog
      open={open}
      onClose={handleClose}
      busy={busy}
      labelledBy={`${id}-title`}
      describedBy={`${id}-description`}
      className="max-w-md"
    >
      <div className="p-5 sm:p-6">
        <span className="grid h-11 w-11 place-items-center rounded-md bg-rose-50 text-rose-700">
          <FiTrash2
            aria-hidden="true"
            className="h-5 w-5"
            strokeWidth={1.7}
          />
        </span>

        <h2
          id={`${id}-title`}
          className="mt-4 text-base font-bold text-text-dark"
        >
          حذف آدرس
        </h2>

        <p
          id={`${id}-description`}
          className="mt-2 text-sm leading-8 text-text-muted"
        >
          این آدرس از فهرست آدرس‌های شما حذف شود؟
        </p>

        <div className="mt-4 rounded-md border border-border bg-light-gray p-3">
          <p className="text-xs font-semibold leading-7 text-text-dark">
            {address?.fullName || "گیرنده"}
          </p>

          <p className="mt-1 whitespace-pre-line break-words text-xs leading-7 text-text-muted">
            {[address?.province, address?.city]
              .filter(Boolean)
              .join("، ")}
            {address?.addressLine
              ? ` — ${address.addressLine}`
              : ""}
          </p>

          {address?.isDefault && (
            <p className="mt-2 text-[11px] text-action">
              این آدرس، آدرس پیش‌فرض شماست.
            </p>
          )}
        </div>

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs leading-7 text-rose-700"
          >
            {error}
          </p>
        )}

        <div className="mt-5 flex justify-end gap-2 border-t border-border pt-4">
          <button
            type="button"
            autoFocus
            onClick={handleClose}
            disabled={busy}
            className={addressButtonClass}
          >
            انصراف
          </button>

          <button
            type="button"
            onClick={handleConfirm}
            disabled={busy}
            className="
              inline-flex min-h-10 items-center justify-center
              rounded-md bg-rose-700 px-4 py-2
              text-xs font-semibold text-white
              transition-colors hover:bg-rose-800
              focus-visible:outline-2 focus-visible:outline-offset-2
              focus-visible:outline-rose-700
              disabled:cursor-not-allowed disabled:opacity-50
            "
          >
            {busy ? "در حال حذف…" : "حذف آدرس"}
          </button>
        </div>
      </div>
    </AddressDialog>
  );
}