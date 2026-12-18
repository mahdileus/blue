"use client";

function formatPrice(value) {
  return new Intl.NumberFormat("fa-IR").format(Number(value) || 0);
}

import { FiShoppingCart, FiPackage, FiTruck, FiShield, FiCreditCard, FiCheckCircle } from "react-icons/fi";

const icons = {
  cart: FiShoppingCart,
  package: FiPackage,
  truck: FiTruck,
  shield: FiShield,
  card: FiCreditCard,
};

function Icon({ name, className }) {
  const Glyph = icons[name];
  return Glyph ? <Glyph className={className} strokeWidth={1.65} aria-hidden="true" /> : null;
}

export default function ProductPurchaseBox({
  product,
  pricing,
  quantity,
  onIncrease,
  onDecrease,
  onAddToCart,
  canBuy,
  isLoading,
  selectableStock,
}) {
  const isPartnerPrice = pricing?.priceType === "partner";

  const finalPrice = Number(pricing?.finalPrice) || 0;
  const basePrice = Number(pricing?.basePrice) || 0;

  const stockStatus =
    product?.publishStatus !== "published"
      ? "این محصول منتشر نشده است"
      : product?.status !== "out_of_stock" && selectableStock > 0
        ? `${formatPrice(selectableStock)} عدد موجود`
        : "ناموجود";

  const discountText = pricing?.hasDiscount && Number(pricing?.discountPercent) > 0
    ? `${pricing.discountPercent}٪ تخفیف`
    : pricing?.isVariable && pricing?.maxDiscountPercent > 0
      ? `تا ${pricing.maxDiscountPercent}٪ تخفیف`
      : null;

  return (
    <div dir="rtl" className="w-full min-w-0 space-y-4">
      <div className="flex items-center gap-3 border-b border-border pb-4">
        <div
          className="
            flex h-11 w-11 shrink-0 items-center justify-center
            rounded-md bg-fourth
            text-action
          "
        >
          <Icon name="cart" className="h-5 w-5" />
        </div>

        <div>
          <h3 className="text-base font-semibold text-action">
            خرید محصول
          </h3>

          <p className="mt-1 text-xs leading-5 text-text-muted">
            تعداد را انتخاب کنید و محصول را به سبد خرید اضافه کنید
          </p>
        </div>
      </div>

      {isPartnerPrice ? (
        <div
          className="
            flex items-center justify-center gap-2 rounded-md
            border border-border bg-light-gray
            px-3 py-2.5 text-sm font-medium text-action
          "
        >
          <FiCheckCircle size={17} aria-hidden="true" />

          قیمت ویژه همکار
        </div>
      ) : null}

      <div
        className="
          rounded-md border border-border
          bg-light-gray p-3.5
        "
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-sm font-medium text-text">
            <Icon
              name="package"
              className="h-4.5 w-4.5 text-action"
            />
            تعداد سفارش
          </span>

          <span
            className={`
              rounded-sm px-2.5 py-1 text-xs font-bold
              ${
                product?.status !== "out_of_stock" && product?.publishStatus === "published" && selectableStock > 0
                  ? "bg-light-gray text-action"
                  : "bg-fourth/60 text-red"
              }
            `}
          >
            {stockStatus}
          </span>
        </div>

        <div
          className="
            flex items-center justify-between overflow-hidden
            rounded-md border border-border
            bg-white
          "
        >
          <button
            type="button"
            onClick={onDecrease}
            disabled={quantity <= 1 || !canBuy || isLoading}
            className="
              flex h-11 w-12 items-center justify-center
              text-xl font-semibold text-action
              transition hover:bg-fourth
              disabled:cursor-not-allowed disabled:opacity-40
            "
            aria-label="کاهش تعداد"
          >
            −
          </button>

          <span className="font-semibold text-text">
            {formatPrice(quantity)}
          </span>

          <button
            type="button"
            onClick={onIncrease}
            disabled={quantity >= selectableStock || !canBuy || isLoading}
            className="
              flex h-11 w-12 items-center justify-center
              text-xl font-semibold text-action
              transition hover:bg-fourth
              disabled:cursor-not-allowed disabled:opacity-40
            "
            aria-label="افزایش تعداد"
          >
            +
          </button>
        </div>
      </div>

      <div
        className="
          rounded-md border border-border
          bg-white p-3.5
          
        "
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <span className="text-sm font-medium text-text">
            قیمت نهایی
          </span>

          {discountText ? (
            <span
              className="
                rounded-sm bg-fourth/60 px-3 py-1
                text-xs font-medium text-red
              "
            >
              {discountText}
            </span>
          ) : null}
        </div>

        {pricing?.hasDiscount && basePrice > finalPrice ? (
          <div className="mb-1 text-end">
            <span className="text-sm font-bold text-text-muted line-through">
              {formatPrice(basePrice)} تومان
            </span>
          </div>
        ) : null}

        <div className="text-end">
          <span className="text-2xl font-semibold text-action">
            {formatPrice(finalPrice)}
          </span>

          <span className="mr-1 text-sm font-medium text-text-muted">
            تومان
          </span>
        </div>

        {isPartnerPrice ? (
          <p className="mt-2 text-end text-xs font-bold text-action">
            این قیمت مخصوص همکار تأییدشده است
          </p>
        ) : null}
      </div>

      <div className="grid gap-2 text-xs font-bold text-text-muted">
        <div className="flex items-center gap-2 rounded-md bg-light-gray px-3 py-2.5">
          <Icon name="truck" className="h-4.5 w-4.5 text-action" />
          ارسال سریع پس از ثبت سفارش
        </div>

        <div className="flex items-center gap-2 rounded-md bg-light-gray px-3 py-2.5">
          <Icon name="shield" className="h-4.5 w-4.5 text-action" />
          تضمین اصالت و سلامت کالا
        </div>

        <div className="flex items-center gap-2 rounded-md bg-light-gray px-3 py-2.5">
          <Icon name="card" className="h-4.5 w-4.5 text-action" />
          پرداخت امن و ثبت سفارش آنلاین
        </div>
      </div>

      <button
        type="button"
        onClick={onAddToCart}
        disabled={!canBuy || isLoading}
        className="
          flex w-full items-center justify-center gap-2 rounded-md
          bg-action px-4 py-3.5
          text-sm font-semibold text-white
          
          transition-all duration-300
           hover:bg-text-dark
          disabled:cursor-not-allowed disabled:opacity-50
          disabled:hover:translate-y-0 disabled:hover:bg-action
          md:text-base
        "
      >
        <Icon name="cart" className="h-5 w-5" />

        <span>
          {isLoading
            ? "در حال افزودن..."
            : !canBuy
              ? "فعلاً قابل خرید نیست"
              : "افزودن به سبد خرید"}
        </span>
      </button>
    </div>
  );
}
