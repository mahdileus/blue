"use client";

import CheckoutIcon from "./CheckoutIcons";
import { sectionClass, formatPrice, toNumber } from "./checkoutUi";

export default function ShippingSection({ checkout }) {
  const {
    shippingMethods,
    selectedShippingMethodId,
    setSelectedShippingMethodId,
    isLoading,
    isFetching,
    isPlacingOrder,
  } = checkout;

  const methods = Array.isArray(shippingMethods)
    ? shippingMethods.filter((method) => method?.id != null || method?._id != null)
    : [];

  const disabled = Boolean(isFetching || isPlacingOrder);

  return (
    <section aria-labelledby="checkout-shipping-title" className={sectionClass}>
      <div className="mb-5 flex items-center gap-2.5">
        <CheckoutIcon name="truck" className="h-5 w-5 text-action" />

        <h2 id="checkout-shipping-title" className="text-base font-bold text-text-dark">
          روش ارسال
        </h2>
      </div>

      {isLoading ? (
        <p role="status" className="bg-light-gray p-4 text-sm text-text-muted">
          در حال دریافت روش‌های ارسال…
        </p>
      ) : methods.length === 0 ? (
        <p className="rounded-sm border border-dashed border-border p-4 text-sm leading-7 text-text-muted">
          در حال حاضر روش ارسالی برای انتخاب وجود ندارد.
        </p>
      ) : (
        <fieldset disabled={disabled} className="space-y-3">
          <legend className="sr-only">انتخاب روش ارسال سفارش</legend>

          {methods.map((method) => {
            const methodId = String(method.id ?? method._id);
            const selected = String(selectedShippingMethodId) === methodId;
            const price = toNumber(method.price, null);

            return (
              <label
                key={methodId}
                className={`
                  block rounded-sm border p-4 transition-colors
                  focus-within:outline-2 focus-within:outline-offset-2
                  focus-within:outline-action
                  ${
                    selected
                      ? "border-action bg-fourth/40"
                      : "border-border hover:border-primary"
                  }
                  ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}
                `}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="shipping-method"
                    value={methodId}
                    checked={selected}
                    onChange={() => setSelectedShippingMethodId(methodId)}
                    className="mt-1 h-4 w-4 shrink-0 accent-action"
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-text-dark">
                        {method.name}
                      </span>

                      <span className={`text-xs font-semibold ${price === 0 ? "text-emerald-700" : "text-text-dark"}`}>
                        {price === null
                          ? "هزینه مشخص نشده"
                          : price === 0
                            ? "رایگان"
                            : formatPrice(price)}
                      </span>
                    </div>

                    {method.description && (
                      <p className="mt-2 text-xs leading-7 text-text-muted">
                        {method.description}
                      </p>
                    )}
                  </div>
                </div>
              </label>
            );
          })}
        </fieldset>
      )}
    </section>
  );
}