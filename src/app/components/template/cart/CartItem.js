import Image from "next/image";
import Link from "next/link";
import CartIcon from "./CartIcons";

function toNumber(value, fallback = 0) {
  if (value == null || value === "") return fallback;
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function formatPrice(value) {
  return toNumber(value).toLocaleString("fa-IR");
}

function formatPercent(value) {
  return toNumber(value).toLocaleString("fa-IR");
}

function getImageSrc(product) {
  if (typeof product?.thumbnail === "string") {
    return product.thumbnail;
  }

  if (product?.thumbnail?.url) {
    return product.thumbnail.url;
  }

  if (typeof product?.image === "string") {
    return product.image;
  }

  if (product?.image?.url) {
    return product.image.url;
  }

  return "/images/placeholder-product.png";
}

function getVariantLabel(variant) {
  return variant?.name || variant?.value || variant?.title || null;
}

function getMaxStock(item, product, variant) {
  const candidates = [item?.availableStock, variant?.stock, product?.stock, product?.totalStock];
  const value = candidates.find(value => value != null && value !== "" && Number.isFinite(Number(value)));
  return Math.max(0, toNumber(value));
}

function getItemPricingSnapshot(item) {
  const quantity = toNumber(item?.quantity);

  const basePrice = toNumber(item?.price ?? item?.unitPrice);
  const discountPercent = toNumber(item?.discountPercent);

  const calculatedFinalUnitPrice = Math.max(
    Math.round(basePrice * (1 - discountPercent / 100)),
    0
  );

  const finalUnitPrice = toNumber(
    item?.finalUnitPrice,
    calculatedFinalUnitPrice
  );

  const lineBaseTotal = basePrice * quantity;

  const lineTotal = toNumber(item?.totalPrice, finalUnitPrice * quantity);

  const lineDiscount = Math.max(lineBaseTotal - lineTotal, 0);

  const priceType = item?.priceType === "partner" ? "partner" : "regular";

  return {
    priceType,
    isPartnerPrice: priceType === "partner",
    basePrice,
    finalUnitPrice,
    discountPercent,
    hasDiscount: discountPercent > 0 || basePrice > finalUnitPrice,
    lineBaseTotal,
    lineTotal,
    lineDiscount,
  };
}

export default function CartItem({
  item,
  onQuantityChange,
  onRemove,
  isUpdating,
  isRemoving,
  busy = false,
}) {
  const product = item?.product || {};
  const variant = item?.variant || null;

  const title = product?.title || "محصول بدون عنوان";
  const slug = product?.slug;

  const imageSrc = getImageSrc(product);
  const variantLabel = getVariantLabel(variant);

  const quantity = toNumber(item?.quantity);

  const maxStock = getMaxStock(item, product, variant);
  const isAvailable = item?.isAvailable ?? maxStock > 0;

  const {
    isPartnerPrice,
    basePrice,
    finalUnitPrice,
    discountPercent,
    hasDiscount,
    lineTotal,
    lineDiscount,
  } = getItemPricingSnapshot(item);

  const handleDecrease = () => {
    if (busy || isUpdating || isRemoving || !isAvailable) return;

    if (quantity <= 1) {
      onRemove(item._id);
      return;
    }

    onQuantityChange(item._id, quantity - 1, maxStock);
  };

  const handleIncrease = () => {
    if (busy || isUpdating || isRemoving || !isAvailable) return;
    if (quantity >= maxStock) return;

    onQuantityChange(item._id, quantity + 1, maxStock);
  };

  const handleRemove = () => {
    if (busy || isRemoving || isUpdating) return;
    onRemove(item._id);
  };

  const isBusy = busy || isUpdating || isRemoving;

  return (
    <article
      aria-busy={Boolean(isBusy)}
      className="overflow-hidden rounded-2xl border border-border bg-white p-3 transition-colors duration-200 md:p-4"
    >
      <div className="flex flex-col gap-4 sm:flex-row">
        <Link
          href={slug ? `/products/${slug}` : "#"}
          className="relative mx-auto h-32 w-32 shrink-0 overflow-hidden rounded-md border border-border bg-light-gray sm:mx-0 sm:h-28 sm:w-28 md:h-32 md:w-32"
        >
          <Image
            src={imageSrc}
            alt={title}
            fill
            className="object-contain p-2"
            sizes="140px"
          />
        </Link>

        <div className="flex min-w-0 flex-1 flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              {slug ? (
                <Link
                  href={`/products/${slug}`}
                  className="line-clamp-2 text-sm font-semibold leading-7 text-text-dark transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action hover:text-action md:text-base"
                >
                  {title}
                </Link>
              ) : (
                <p className="line-clamp-2 text-sm font-semibold leading-7 text-action md:text-base">
                  {title}
                </p>
              )}

              <div className="mt-2 flex flex-wrap items-center gap-2">
                {variantLabel ? (
                  <span
                    className="rounded-sm bg-fourth px-3 py-1 text-xs font-medium text-action"
                  >
                    {variantLabel}
                  </span>
                ) : null}

                {isPartnerPrice ? (
                  <span
                    className="rounded-sm bg-light-gray px-3 py-1 text-xs font-medium text-emerald-700"
                  >
                    قیمت همکار
                  </span>
                ) : null}

                {hasDiscount && discountPercent > 0 ? (
                  <span
                    className="rounded-sm bg-fourth/50 px-3 py-1 text-xs font-medium text-rose-700"
                  >
                    {formatPercent(discountPercent)}٪ تخفیف
                  </span>
                ) : null}
              </div>

              {!isAvailable ? (
                <p className="mt-3 text-xs font-medium text-rose-700">
                  این محصول در حال حاضر ناموجود است
                </p>
              ) : null}

              {isAvailable && maxStock > 0 && maxStock <= 5 ? (
                <p className="mt-3 text-xs font-medium text-amber-600">
                  تنها {formatPrice(maxStock)} عدد موجود است
                </p>
              ) : null}
            </div>

            <button
              type="button"
              onClick={handleRemove}
              disabled={isBusy}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-fourth/50 text-rose-700 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="حذف از سبد خرید"
            >
              <CartIcon name={isRemoving ? "loader" : "trash"} className={`h-5 w-5 ${isRemoving ? "animate-spin" : ""}`} />
            </button>
          </div>

          <div
            className="flex flex-col gap-4 rounded-md bg-light-gray p-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div
              className="flex w-fit items-center overflow-hidden rounded-2xl border border-border bg-white"
            >
              <button
                type="button"
                disabled={isBusy || !isAvailable}
                onClick={handleDecrease}
                className="flex h-11 w-12 items-center justify-center text-action transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action hover:bg-fourth disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="کاهش تعداد"
              >
                <CartIcon name="minus" className="h-4 w-4" />
              </button>

              <span
                className="flex h-11 min-w-12 items-center justify-center px-3 text-sm font-semibold text-text"
              >
                {isUpdating ? <CartIcon name="loader" className="size-4 animate-spin" /> : formatPrice(quantity)}
              </span>

              <button
                type="button"
                disabled={quantity >= maxStock || isBusy || !isAvailable}
                onClick={handleIncrease}
                className="flex h-11 w-12 items-center justify-center text-action transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action hover:bg-fourth disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="افزایش تعداد"
              >
                <CartIcon name="plus" className="h-4 w-4" />
              </button>
            </div>

            <div className="text-right">
              <div className="text-base font-semibold text-action md:text-lg">
                {formatPrice(lineTotal)}
                <span className="mr-1 text-xs font-medium text-text-muted">
                  تومان
                </span>
              </div>

              {hasDiscount && basePrice > finalUnitPrice ? (
                <div className="mt-1 space-y-1">
                  <p className="text-xs font-medium text-text-muted">
                    <span className="line-through">
                      {formatPrice(basePrice)}
                    </span>
                    {" ← "}
                    <span>{formatPrice(finalUnitPrice)}</span>
                    {" × "}
                    <span>{formatPrice(quantity)}</span>
                  </p>

                  {lineDiscount > 0 ? (
                    <p className="text-xs font-medium text-emerald-700">
                      سود شما: {formatPrice(lineDiscount)} تومان
                    </p>
                  ) : null}
                </div>
              ) : (
                <p className="mt-1 text-xs font-medium text-text-muted">
                  {formatPrice(finalUnitPrice)} × {formatPrice(quantity)}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
