"use client";

import { useRef, useState } from "react";

import CheckoutIcon from "./CheckoutIcons";
import {
  sectionClass,
  primaryClass,
  formatPrice,
  toNumber,
} from "./checkoutUi";

function getItemTitle(item) {
  return (
    item?.title ||
    item?.productSnapshot?.title ||
    item?.product?.title ||
    "محصول"
  );
}

function getItemPricing(item) {
  const quantity = Math.max(toNumber(item?.quantity), 0);

  const basePrice = toNumber(
    item?.basePrice ??
      item?.price ??
      item?.unitPrice ??
      item?.product?.price
  );

  const discountPercent = toNumber(item?.discountPercent);

  const fallbackUnitPrice = Math.max(
    Math.round(basePrice * (1 - discountPercent / 100)),
    0
  );

  const finalUnitPrice = toNumber(
    item?.finalUnitPrice ?? item?.finalPrice ?? item?.payablePrice,
    fallbackUnitPrice
  );

  const lineTotal = toNumber(
    item?.totalPrice ?? item?.lineTotal,
    finalUnitPrice * quantity
  );

  const lineBaseTotal = basePrice * quantity;

  return {
    quantity,
    finalUnitPrice,
    lineTotal,
    lineBaseTotal,
    lineDiscount: Math.max(lineBaseTotal - lineTotal, 0),
    isPartnerPrice:
      String(item?.priceType || "").toLowerCase() === "partner",
  };
}

export default function OrderSummary({ checkout }) {
  const submittingRef = useRef(false);
  const [localSubmitting, setLocalSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const orderItems = Array.isArray(checkout?.items)
    ? checkout.items
    : Array.isArray(checkout?.cart)
      ? checkout.cart
      : [];

  const pricing = checkout?.pricing || {};
  const snapshots = orderItems.map(getItemPricing);

  const calculatedSubtotal = snapshots.reduce(
    (sum, item) => sum + item.lineBaseTotal,
    0
  );

  const calculatedDiscount = snapshots.reduce(
    (sum, item) => sum + item.lineDiscount,
    0
  );

  const calculatedItemsTotal = snapshots.reduce(
    (sum, item) => sum + item.lineTotal,
    0
  );

  const subtotal = toNumber(
    pricing.subtotal ?? checkout?.subtotal,
    calculatedSubtotal
  );

  const itemsDiscount = toNumber(
    pricing.itemsDiscount ?? checkout?.itemsDiscount,
    calculatedDiscount
  );

  const couponDiscount = toNumber(
    pricing.couponDiscount ?? checkout?.couponDiscount
  );

  const shippingValue = pricing.shippingCost ?? checkout?.shippingCost;
  const shippingCost = toNumber(shippingValue, null);

  const payable = toNumber(
    pricing.totalPayable ?? checkout?.totalPayable,
    Math.max(
      calculatedItemsTotal - couponDiscount + (shippingCost ?? 0),
      0
    )
  );

  const partnerCount = toNumber(
    checkout?.partnerItemsCount ?? pricing.partnerItemsCount,
    snapshots.reduce(
      (sum, item) => sum + (item.isPartnerPrice ? item.quantity : 0),
      0
    )
  );

  const hasPartnerPricing =
    checkout?.hasPartnerPricing ??
    pricing.hasPartnerPricing ??
    partnerCount > 0;

  const isSubmitting = Boolean(
    checkout?.isPlacingOrder || localSubmitting
  );

  const isUpdating = Boolean(
    checkout?.isLoading ||
    checkout?.isFetching ||
    checkout?.validatingCoupon
  );

  const isDisabled =
    !checkout?.canSubmitOrder ||
    isSubmitting ||
    isUpdating ||
    orderItems.length === 0 ||
    typeof checkout?.placeOrder !== "function";

  async function handleSubmit() {
    if (isDisabled || submittingRef.current) return;

    submittingRef.current = true;
    setLocalSubmitting(true);
    setSubmitError("");

    try {
      await checkout.placeOrder();
    } catch (error) {
      setSubmitError(error?.message || "ثبت سفارش انجام نشد؛ دوباره تلاش کنید.");
    } finally {
      submittingRef.current = false;
      setLocalSubmitting(false);
    }
  }

  return (
    <aside
      aria-labelledby="checkout-summary-title"
      className={`${sectionClass} self-start lg:sticky lg:top-24`}
    >
      <div className="mb-5 flex items-center gap-2.5">
        <CheckoutIcon name="bag" className="h-5 w-5 text-action" />

        <h2 id="checkout-summary-title" className="text-base font-bold text-text-dark">
          خلاصه سفارش
        </h2>
      </div>

      <ul className="max-h-72 divide-y divide-border overflow-y-auto border-y border-border">
        {orderItems.map((item, index) => {
          const snapshot = snapshots[index];

          return (
            <li key={item?._id || item?.id || index} className="py-4">
              <p className="break-words text-xs font-medium leading-7 text-text-dark">
                {getItemTitle(item)}
              </p>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-text-muted">
                  تعداد: {snapshot.quantity.toLocaleString("fa-IR")}
                </span>

                <span className="text-xs font-semibold text-text-dark">
                  {formatPrice(snapshot.lineTotal)}
                </span>
              </div>

              <p className="mt-2 text-[10px] leading-6 text-text-muted">
                قیمت واحد: {formatPrice(snapshot.finalUnitPrice)}
              </p>

              {snapshot.isPartnerPrice && (
                <p className="mt-1 text-[10px] text-action">
                  قیمت ویژه همکار
                </p>
              )}
            </li>
          );
        })}
      </ul>

      <dl className="mt-5 space-y-3">
        <Row label="جمع جزء" value={formatPrice(subtotal)} />

        {hasPartnerPricing && (
          <Row
            label="کالا با قیمت همکار"
            value={`${partnerCount.toLocaleString("fa-IR")} عدد`}
          />
        )}

        {itemsDiscount > 0 && (
          <Row
            label="تخفیف کالاها"
            value={formatPrice(itemsDiscount)}
            valueClass="text-emerald-700"
          />
        )}

        {couponDiscount > 0 && (
          <Row
            label="تخفیف کد"
            value={formatPrice(couponDiscount)}
            valueClass="text-emerald-700"
          />
        )}

        <Row
          label="هزینه ارسال"
          value={
            !checkout?.selectedShippingMethodId || shippingCost === null
              ? "پس از انتخاب روش ارسال"
              : shippingCost === 0
                ? "رایگان"
                : formatPrice(shippingCost)
          }
        />

        <div className="border-t border-border pt-4">
          <dt className="text-xs text-text-muted">مبلغ قابل پرداخت</dt>

          <dd className="mt-2 text-lg font-bold tabular-nums text-text-dark">
            {isUpdating ? "در حال به‌روزرسانی…" : formatPrice(payable)}
          </dd>
        </div>
      </dl>

      {submitError && (
        <p role="alert" className="mt-4 text-xs leading-7 text-rose-700">
          {submitError}
        </p>
      )}

      <button
        type="button"
        disabled={isDisabled}
        onClick={handleSubmit}
        className={`${primaryClass} mt-5 w-full`}
      >
        <CheckoutIcon
          name={isSubmitting ? "loader" : "card"}
          className={`h-4 w-4 ${isSubmitting ? "animate-spin" : ""}`}
        />

        {isSubmitting
          ? "در حال ثبت سفارش…"
          : isUpdating
            ? "در حال به‌روزرسانی…"
            : "ثبت سفارش"}
      </button>

      <p className="mt-3 text-center text-[11px] leading-7 text-text-muted">
        پیش از ثبت، آدرس تحویل و جزئیات سفارش را بررسی کنید.
      </p>
    </aside>
  );
}

function Row({ label, value, valueClass = "text-text-dark" }) {
  return (
    <div className="flex items-baseline justify-between gap-4 text-xs leading-6">
      <dt className="text-text-muted">{label}</dt>
      <dd className={`text-left font-medium ${valueClass}`}>{value}</dd>
    </div>
  );
}