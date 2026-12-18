"use client";

import { useRouter } from "next/navigation";
import CartIcon from "./CartIcons";

function numeric(value, fallback = 0) {
  if (value == null || value === "") return fallback;
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}
function unitPrice(item) {
  if (item.finalUnitPrice != null) return numeric(item.finalUnitPrice);
  return Math.max(0, Math.round(numeric(item.price ?? item.unitPrice) * (1 - numeric(item.discountPercent) / 100)));
}
function money(amount) {
  return amount.toLocaleString("fa-IR") + " تومان";
}
function Row({ label, children, emphasis = false }) {
  return <div className="flex flex-wrap items-baseline justify-between gap-2">
    <dt className="text-text-muted">{label}</dt>
    <dd className={emphasis ? "font-semibold text-action" : "font-medium text-text"}>{children}</dd>
  </div>;
}

export default function CartSummary({ cart, onCheckout, user, isAuthenticated, authLoading = false, busy = false }) {
  const router = useRouter();
  const items = Array.isArray(cart?.items) ? cart.items : [];
  const pricing = cart?.pricing || {};
  const count = numeric(cart?.totalItems, items.reduce((n, i) => n + numeric(i.quantity), 0));
  const subtotal = numeric(pricing.subtotal ?? cart?.subtotal, items.reduce((n, i) => n + unitPrice(i) * numeric(i.quantity), 0));
  const discount = numeric(pricing.itemsDiscount ?? cart?.itemsDiscount, items.reduce((n, i) => n + Math.max(numeric(i.price ?? i.unitPrice) - unitPrice(i), 0) * numeric(i.quantity), 0));
  const coupon = numeric(pricing.couponDiscount ?? cart?.couponDiscount);
  const shipping = numeric(pricing.shippingCost ?? cart?.shippingCost);
  const total = numeric(pricing.totalPrice ?? cart?.totalPrice, Math.max(subtotal - coupon, 0));
  const payable = numeric(pricing.totalPayable ?? cart?.totalPayable ?? cart?.finalTotal, total + shipping);
  const partnerCount = numeric(cart?.partnerItemsCount ?? pricing.partnerItemsCount, items.reduce((n, i) => n + (i.priceType === "partner" ? numeric(i.quantity) : 0), 0));
  const hasPartner = cart?.hasPartnerPricing ?? pricing.hasPartnerPricing ?? (partnerCount > 0);
  function checkout() {
    if (authLoading || busy || count <= 0) return;
    if (!(isAuthenticated ?? Boolean(user))) {
      router.push("/login-register?redirect=%2Fcheckout");
      return;
    }
    onCheckout?.();
  }
  return (
    <aside aria-label="خلاصه سفارش" className="self-start rounded-2xl border border-border bg-white lg:sticky lg:top-24">
      <h2 className="flex items-center gap-2 rounded-t-2xl border-b border-border bg-linear-to-l from-primary/10 to-white px-4 py-3 text-base font-semibold"><CartIcon name="bag" className="text-action" />خلاصه سفارش</h2>
      <div className="p-4">
        <dl className="space-y-3 text-xs leading-6 tabular-nums">
          <Row label="تعداد کالا">{count.toLocaleString("fa-IR")} عدد</Row>
          {hasPartner && <Row label="کالا با قیمت همکار">{partnerCount.toLocaleString("fa-IR")} عدد</Row>}
          <Row label="جمع کالاها (پس از تخفیف)">{money(subtotal)}</Row>
          {discount > 0 && <Row label="تخفیف اعمال‌شده کالاها">{money(discount)}</Row>}
          {coupon > 0 && <Row label="تخفیف کد">{money(coupon)}</Row>}
          {discount + coupon > 0 && <Row label="مجموع تخفیف" emphasis>{money(discount + coupon)}</Row>}
          <Row label="هزینه ارسال">{shipping > 0 ? money(shipping) : "در مرحله بعد"}</Row>
          <div className="border-t border-border pt-3"><dt className="text-sm font-semibold">مبلغ قابل پرداخت</dt><dd className="mt-1 text-lg font-semibold text-text-dark">{money(payable)}</dd></div>
        </dl>
        <button type="button" onClick={checkout} disabled={authLoading || busy || count <= 0}
          className="mt-5 flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-action px-4 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action hover:bg-text-dark disabled:opacity-50">
          {authLoading ? "در حال بررسی ورود…" : "ادامه ثبت سفارش"}<CartIcon name="arrow" className="size-4 rotate-180" />
        </button>
        <p className="mt-3 flex items-center gap-2 text-xs leading-6 text-text-muted"><CartIcon name="shield" className="size-4 text-action" />پرداخت امن و ثبت سفارش آنلاین</p>
        <p className="mt-2 flex items-center gap-2 text-xs leading-6 text-text-muted"><CartIcon name="truck" className="size-4 text-action" />هزینه ارسال در مرحله بعد مشخص می‌شود</p>
      </div>
    </aside>
  );
}
