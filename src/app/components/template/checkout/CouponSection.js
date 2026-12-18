"use client";

import CheckoutIcon from "./CheckoutIcons";
import {
  sectionClass,
  inputClass,
  primaryClass,
} from "./checkoutUi";

export default function CouponSection({ checkout }) {
  const {
    couponCode,
    setCouponCode,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    validatingCoupon,
    isPlacingOrder,
  } = checkout;

  const busy = Boolean(validatingCoupon || isPlacingOrder);
  const canApply = Boolean(couponCode?.trim()) && !busy;

  return (
    <section aria-labelledby="checkout-coupon-title" className={sectionClass}>
      <div className="mb-4 flex items-center gap-2.5">
        <CheckoutIcon name="tag" className="h-5 w-5 text-action" />

        <h2 id="checkout-coupon-title" className="text-base font-bold text-text-dark">
          کد تخفیف
        </h2>
      </div>

      {!appliedCoupon ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (canApply) applyCoupon();
          }}
          aria-busy={Boolean(validatingCoupon)}
        >
          <label htmlFor="checkout-coupon" className="mb-3 block text-xs text-text-muted">
            اگر کد تخفیف دارید، اینجا وارد کنید.
          </label>

          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              id="checkout-coupon"
              name="coupon"
              value={couponCode ?? ""}
              onChange={(event) => setCouponCode(event.target.value)}
              autoComplete="off"
              placeholder="کد تخفیف"
              disabled={busy}
              className={`${inputClass} min-w-0 flex-1`}
            />

            <button
              type="submit"
              disabled={!canApply}
              className={`${primaryClass} shrink-0`}
            >
              {validatingCoupon ? "در حال بررسی…" : "اعمال کد"}
            </button>
          </div>
        </form>
      ) : (
        <div className="flex items-center justify-between gap-3 rounded-sm border border-emerald-200 bg-emerald-50 p-3">
          <div className="min-w-0">
            <p className="text-xs text-emerald-700">کد تخفیف اعمال شد</p>

            <p className="mt-1 break-all text-sm font-semibold text-emerald-800">
              {appliedCoupon.code || couponCode}
            </p>
          </div>

          <button
            type="button"
            onClick={removeCoupon}
            disabled={busy}
            aria-label="حذف کد تخفیف"
            className="
              grid h-10 w-10 shrink-0 place-items-center rounded-sm
              text-text-muted hover:text-rose-700
              focus-visible:outline-2 focus-visible:outline-action
              disabled:cursor-not-allowed disabled:opacity-50
            "
          >
            <CheckoutIcon name="x" className="h-4 w-4" />
          </button>
        </div>
      )}
    </section>
  );
}