"use client";

import { FiMapPin, FiPlus } from "react-icons/fi";
import { addressPrimaryClass } from "./addressUi";

export default function AddressEmptyState({ onCreate }) {
  return (
    <section className="rounded-md border border-dashed border-border bg-white px-4 py-12 text-center">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-md bg-fourth text-action">
        <FiMapPin
          aria-hidden="true"
          className="h-6 w-6"
          strokeWidth={1.6}
        />
      </span>

      <h2 className="mt-5 text-base font-bold text-text-dark">
        هنوز آدرسی ثبت نکرده‌اید
      </h2>

      <p className="mx-auto mt-2 max-w-sm text-sm leading-7 text-text-muted">
        آدرس تحویل سفارش را ذخیره کنید تا هنگام خرید به‌آسانی انتخاب شود.
      </p>

      <button
        type="button"
        onClick={onCreate}
        aria-haspopup="dialog"
        className={`${addressPrimaryClass} mt-5`}
      >
        <FiPlus aria-hidden="true" className="h-4 w-4" />
        افزودن اولین آدرس
      </button>
    </section>
  );
}