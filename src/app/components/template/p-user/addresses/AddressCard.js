"use client";

import {
  FiMapPin,
  FiPhone,
  FiEdit2,
  FiTrash2,
  FiCheck,
} from "react-icons/fi";

import { addressButtonClass } from "./addressUi";

export default function AddressCard({
  address,
  onEdit,
  onDelete,
  onSetDefault,
  disabled = false,
  isDeleting = false,
  isUpdating = false,
  isSettingDefault = false,
}) {
  if (!address) return null;

  const busy =
    disabled ||
    isDeleting ||
    isUpdating ||
    isSettingDefault;

  const location = [
    address.province,
    address.city,
  ].filter(Boolean).join("، ");

  const details = [
    address.plaque ? `پلاک ${address.plaque}` : "",
    address.unit ? `واحد ${address.unit}` : "",
  ].filter(Boolean).join("، ");

  return (
    <article className="flex min-w-0 flex-col rounded-2xl border border-border bg-white p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-fourth text-action">
          <FiMapPin
            aria-hidden="true"
            className="h-[18px] w-[18px]"
            strokeWidth={1.7}
          />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="break-words text-sm font-bold leading-7 text-text-dark">
              {address.fullName || "گیرنده"}
            </h2>

            {address.isDefault && (
              <span className="inline-flex items-center gap-1 rounded border border-primary/25 bg-fourth px-2 py-0.5 text-[10px] leading-5 text-action">
                <FiCheck aria-hidden="true" className="h-3 w-3" />
                پیش‌فرض
              </span>
            )}
          </div>

          {address.phone && (
            <p className="mt-1 flex items-center gap-1.5 text-xs text-text-muted">
              <FiPhone aria-hidden="true" className="h-3.5 w-3.5" />
              <bdi dir="ltr">{address.phone}</bdi>
            </p>
          )}
        </div>
      </div>

      <div className="mt-5 flex-1 space-y-2">
        {location && (
          <p className="text-xs font-semibold leading-7 text-text-dark">
            {location}
          </p>
        )}

        <p className="whitespace-pre-line break-words text-sm leading-8 text-text">
          {address.addressLine || "نشانی ثبت نشده است."}
        </p>

        {details && (
          <p className="text-xs leading-7 text-text-muted">
            {details}
          </p>
        )}

        <p className="text-xs leading-7 text-text-muted">
          کد پستی:{" "}
          <bdi dir="ltr" className="font-medium text-text-dark">
            {address.postalCode || "ثبت نشده"}
          </bdi>
        </p>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4">
        {!address.isDefault && (
          <button
            type="button"
            onClick={onSetDefault}
            disabled={busy}
            className={addressButtonClass}
          >
            <FiCheck aria-hidden="true" className="h-3.5 w-3.5" />
            {isSettingDefault ? "در حال تنظیم…" : "انتخاب پیش‌فرض"}
          </button>
        )}

        <button
          type="button"
          onClick={onEdit}
          disabled={busy}
          aria-haspopup="dialog"
          className={addressButtonClass}
        >
          <FiEdit2 aria-hidden="true" className="h-3.5 w-3.5" />
          {isUpdating ? "در حال ذخیره…" : "ویرایش"}
        </button>

        <button
          type="button"
          onClick={onDelete}
          disabled={busy}
          aria-haspopup="dialog"
          className="
            mr-auto inline-flex min-h-10 items-center justify-center gap-2
            rounded-md px-3 py-2 text-xs font-medium text-rose-700
            transition-colors hover:bg-rose-50
            focus-visible:outline-2 focus-visible:outline-offset-2
            focus-visible:outline-rose-600
            disabled:cursor-not-allowed disabled:opacity-50
          "
        >
          <FiTrash2 aria-hidden="true" className="h-3.5 w-3.5" />
          {isDeleting ? "در حال حذف…" : "حذف"}
        </button>
      </div>
    </article>
  );
}