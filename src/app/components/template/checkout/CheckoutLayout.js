import Link from "next/link";

import AddressSection from "./AddressSection";
import ShippingSection from "./ShippingSection";
import CouponSection from "./CouponSection";
import PaymentSection from "./PaymentSection";
import OrderSummary from "./OrderSummary";
import CheckoutIcon from "./CheckoutIcons";

export default function CheckoutLayout({ checkout }) {
  return (
    <main
      dir="rtl"
      className="min-h-screen bg-light-gray py-7 font-yekan-bakh text-text md:py-10"
    >
      <div className="container">
        <header className="mb-7 flex flex-wrap items-start justify-between gap-4 border-b border-border pb-6">
          <div>
            <div className="flex items-center gap-2.5">
              <CheckoutIcon name="card" className="h-5 w-5 text-action" />

              <h1 className="text-xl font-bold text-text-dark md:text-2xl">
                تکمیل سفارش
              </h1>
            </div>

            <p className="mt-2 text-xs leading-7 text-text-muted">
              آدرس تحویل و روش ارسال را انتخاب و جزئیات سفارش را بررسی کنید.
            </p>
          </div>

          <Link
            href="/cart"
            className="
              inline-flex min-h-10 items-center gap-2 rounded-sm
              text-xs text-text-muted transition-colors hover:text-action
              focus-visible:outline-2 focus-visible:outline-offset-2
              focus-visible:outline-action
            "
          >
            <CheckoutIcon name="arrow" className="h-4 w-4" />
            بازگشت به سبد خرید
          </Link>
        </header>

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_350px] xl:gap-7">
          <div className="min-w-0 space-y-5">
            <AddressSection checkout={checkout} />
            <ShippingSection checkout={checkout} />
            <PaymentSection checkout={checkout} />
            <CouponSection checkout={checkout} />
          </div>

          <OrderSummary checkout={checkout} />
        </div>
      </div>
    </main>
  );
}