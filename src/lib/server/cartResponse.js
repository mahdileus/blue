import "server-only";

import Cart from "@/models/Cart";
import Product from "@/models/Product";

import {
  calcFinalPrice,
  getOrderItemPricing,
  toNumber,
} from "@/utils/productPricing";

// ---------- Helpers ----------

function getImageUrl(image) {
  if (typeof image === "string") return image;
  return image?.url || "";
}

function buildProductSnapshot(product) {
  return {
    title: product?.title || "",
    slug: product?.slug || "",
    thumbnail: getImageUrl(product?.thumbnail),
    sku: product?.sku || "",
  };
}

function buildVariantSnapshot(variant, previousSnapshot = null) {
  if (!variant) return null;

  return {
    ...(previousSnapshot || {}),
    variantId: variant._id,
    name: variant.name || "",
    sku: variant.sku || "",
    image: getImageUrl(variant.image),
  };
}

function buildUnavailableItem(item, product, reason, message) {
  return {
    _id: item._id,
    productId: product?._id || null,
    productSnapshot: product
      ? buildProductSnapshot(product)
      : item.productSnapshot || null,
    variant: item.variant || null,
    quantity: toNumber(item.quantity),
    isAvailable: false,
    includedInTotals: false,
    reason,
    message,
  };
}

// ---------- Empty cart ----------

export function getEmptyCartResponse() {
  return {
    items: [],
    unavailableItems: [],

    totalItems: 0,
    itemsCount: 0,
    totalPrice: 0,
    totalPayable: 0,

    partnerItemsCount: 0,
    hasPartnerPricing: false,
    hasPriceChanges: false,
    hasUnavailableItems: false,
    canCheckout: false,

    pricing: {
      subtotal: 0,
      itemsDiscount: 0,
      couponDiscount: 0,
      shippingCost: 0,
      tax: 0,
      totalPrice: 0,
      totalPayable: 0,
    },
  };
}

// ---------- Current cart pricing ----------

/**
 * پیش‌شرط:
 * اتصال دیتابیس و بررسی مالکیت سبد در route انجام شده باشد.
 *
 * user باید از احراز هویت سمت سرور دریافت شود.
 *
 * این تابع:
 * - قیمت و موجودی فعلی را از محصول می‌خواند.
 * - سند سبد را تغییر نمی‌دهد.
 * - سفارش‌های قبلی را تغییر نمی‌دهد.
 * - موجودی را رزرو یا کم نمی‌کند.
 */
export async function getPopulatedCartResponse(
  cartId,
  user = null
) {
  if (!cartId) return getEmptyCartResponse();

  const cart = await Cart.findById(cartId)
    .populate({
      path: "items.product",
      model: Product,
      select: [
        "title",
        "slug",
        "sku",
        "thumbnail",
        "price",
        "discountPercent",
        "partnerPrice",
        "partnerDiscountPercent",
        "stock",
        "totalStock",
        "variants",
        "publishStatus",
        "isVariable",
      ].join(" "),
    })
    .lean();

  if (!cart) return getEmptyCartResponse();

  const items = [];
  const unavailableItems = [];

  let subtotal = 0;
  let itemsDiscount = 0;
  let totalPrice = 0;
  let totalItems = 0;
  let partnerItemsCount = 0;

  for (const item of cart.items || []) {
    const product = item.product;
    const quantity = toNumber(item.quantity);

    const validQuantity =
      Number.isSafeInteger(quantity) && quantity > 0;

    // شمارنده شامل آیتم‌های نامعتبر هم هست تا سبد به‌اشتباه
    // خالی نمایش داده نشود؛ این موارد باید قابل حذف باشند.
    if (validQuantity) {
      totalItems += quantity;
    }

    if (!product) {
      unavailableItems.push(
        buildUnavailableItem(
          item,
          null,
          "PRODUCT_NOT_FOUND",
          "این محصول دیگر در دسترس نیست."
        )
      );

      continue;
    }

    if (product.publishStatus !== "published") {
      unavailableItems.push(
        buildUnavailableItem(
          item,
          product,
          "PRODUCT_NOT_PUBLISHED",
          "این محصول در حال حاضر قابل خرید نیست."
        )
      );

      continue;
    }

    const variantId = item.variant?.variantId ?? null;

    let pricing;

    try {
      // قیمت دقیق تنوع ثبت‌شده در سبد؛
      // تنوع حذف‌شده با تنوع دیگری جایگزین نمی‌شود.
      pricing = getOrderItemPricing(
        product,
        user,
        variantId
      );
    } catch (error) {
      if (error?.message !== "VARIANT_NOT_FOUND") {
        throw error;
      }

      unavailableItems.push(
        buildUnavailableItem(
          item,
          product,
          "VARIANT_NOT_FOUND",
          "تنوع انتخاب‌شده معتبر نیست؛ محصول را دوباره انتخاب کنید."
        )
      );

      continue;
    }

    const selectedVariant =
      variantId != null
        ? product.variants?.find(
            (variant) =>
              String(variant._id) === String(variantId)
          )
        : null;

    const availableStock = Math.max(
      toNumber(pricing.quantityAvailable),
      0
    );

    const isAvailable =
      validQuantity && availableStock >= quantity;

    const previousPrice = Math.max(
      toNumber(item.price),
      0
    );

    const previousDiscountPercent = toNumber(
      item.discountPercent
    );

    const previousFinalUnitPrice = calcFinalPrice(
      previousPrice,
      previousDiscountPercent
    );

    const previousPriceType =
      item.priceType === "partner"
        ? "partner"
        : "regular";

    const finalUnitPrice = pricing.finalPrice;

    // ابتدا قیمت واحد در تابع مشترک محاسبه می‌شود،
    // سپس در تعداد ضرب می‌شود تا جمع ردیف‌ها یکسان بماند.
    const lineTotal = validQuantity
      ? finalUnitPrice * quantity
      : 0;

    const priceChanged =
      previousPrice !== pricing.basePrice ||
      previousDiscountPercent !== pricing.discountPercent ||
      previousFinalUnitPrice !== finalUnitPrice ||
      previousPriceType !== pricing.priceType;

    let availabilityMessage = "";

    if (!validQuantity) {
      availabilityMessage = "تعداد این آیتم نامعتبر است.";
    } else if (availableStock <= 0) {
      availabilityMessage = "این محصول ناموجود شده است.";
    } else if (availableStock < quantity) {
      availabilityMessage =
        `فقط ${availableStock.toLocaleString("fa-IR")} عدد موجود است.`;
    }

    items.push({
      _id: item._id,

      product,
      productId: product._id,
      productSnapshot: buildProductSnapshot(product),

      variant: buildVariantSnapshot(
        selectedVariant,
        item.variant
      ),
      variantId: selectedVariant?._id ?? null,

      quantity,

      // حفظ نام فیلدهای مورد استفاده در رابط فعلی
      price: pricing.basePrice,
      basePrice: pricing.basePrice,
      discountPercent: pricing.discountPercent,
      finalPrice: finalUnitPrice,
      finalUnitPrice,
      totalPrice: lineTotal,

      priceType: pricing.priceType,
      hasDiscount: pricing.hasDiscount,
      hasPartnerPrice: pricing.hasPartnerPrice,

      availableStock,
      isAvailable,
      includedInTotals: isAvailable,
      availabilityMessage,

      priceChanged,
      previousPrice,
      previousDiscountPercent,
      previousFinalUnitPrice,
      previousPriceType,
    });

    // تعداد درخواستی کاربر خودکار تغییر نمی‌کند.
    // آیتم دارای کسری موجودی تا اصلاح تعداد وارد جمع نمی‌شود.
    if (!isAvailable) continue;

    const lineSubtotal = pricing.basePrice * quantity;

    subtotal += lineSubtotal;
    itemsDiscount += Math.max(
      lineSubtotal - lineTotal,
      0
    );
    totalPrice += lineTotal;

    if (pricing.priceType === "partner") {
      partnerItemsCount += quantity;
    }
  }

  const hasUnavailableItems =
    unavailableItems.length > 0 ||
    items.some((item) => !item.isAvailable);

  const hasPriceChanges = items.some(
    (item) => item.priceChanged
  );

  return {
    items,
    unavailableItems,

    totalItems,
    itemsCount: totalItems,
    totalPrice,
    totalPayable: totalPrice,

    partnerItemsCount,
    hasPartnerPricing: partnerItemsCount > 0,

    hasPriceChanges,
    hasUnavailableItems,

    // این مقدار وضعیت سبد است، نه مجوز نهایی پرداخت.
    canCheckout:
      items.length > 0 && !hasUnavailableItems,

    // مانند مسیرهای فعلی پروژه، ارسال، مالیات و کوپن
    // در این مرحله محاسبه نمی‌شوند.
    pricing: {
      subtotal,
      itemsDiscount,
      couponDiscount: 0,
      shippingCost: 0,
      tax: 0,
      totalPrice,
      totalPayable: totalPrice,
    },
  };
}