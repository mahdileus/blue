"use client";

import CheckoutIcon from "./CheckoutIcons";
import { sectionClass } from "./checkoutUi";

const gateways = [

  {
    id: "sep",
    title: "سپ (پرداخت الکترونیک سامان)",
    description: "پرداخت مستقیم از طریق درگاه بانک سامان",
  },
];

export default function PaymentSection({ checkout }) {
  const selectedGateway = checkout?.paymentGateway || "zibal";
  const disabled = Boolean(checkout?.isPlacingOrder || checkout?.isFetching);

  return (
    <section aria-labelledby="checkout-payment-title" className={sectionClass}>
      <div className="mb-5 flex items-center gap-2.5">
        <CheckoutIcon name="card" className="h-5 w-5 text-action" />
        <h2 id="checkout-payment-title" className="text-base font-bold text-text-dark">
          درگاه پرداخت آنلاین
        </h2>
      </div>

      <fieldset disabled={disabled} className="grid gap-3 sm:grid-cols-2">
        <legend className="sr-only">انتخاب درگاه پرداخت</legend>
        {gateways.map((gateway) => {
          const selected = selectedGateway === gateway.id;
          return (
            <label
              key={gateway.id}
              className={`flex cursor-pointer items-start gap-3 rounded-sm border p-4 transition-colors ${
                selected ? "border-action bg-fourth/40" : "border-border hover:border-primary"
              } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
            >
              <input
                type="radio"
                name="payment-gateway"
                value={gateway.id}
                checked={selected}
                onChange={() => checkout?.setPaymentGateway?.(gateway.id)}
                className="mt-1 h-4 w-4 shrink-0 accent-action"
              />
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-text-dark">
                  {gateway.title}
                </span>
                <span className="mt-1 block text-xs leading-6 text-text-muted">
                  {gateway.description}
                </span>
              </span>
            </label>
          );
        })}
      </fieldset>
      <p className="mt-3 text-[11px] leading-6 text-text-muted">
        اطلاعات کارت بانکی فقط در صفحه امن درگاه پرداخت وارد می‌شود.
      </p>
    </section>
  );
}
