"use client";
import CartState from "./CartState";

export default function CartError() {
  return <CartState icon="warning" title="سبد خرید بارگذاری نشد">
    <p className="mt-2 text-sm leading-7 text-text-muted">اتصال اینترنت را بررسی کنید و دوباره تلاش کنید.</p>
    <button type="button" onClick={() => window.location.reload()} className="mt-5 min-h-11 rounded-full bg-action px-5 text-sm text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action hover:bg-text-dark">تلاش مجدد</button>
  </CartState>;
}
