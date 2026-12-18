// utils/productPricing.js

// ---------- Helpers ----------

export function toNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function nonNegativeNumber(value) {
  return Math.max(toNumber(value), 0);
}

function normalizeDiscount(value) {
  return Math.min(Math.max(toNumber(value), 0), 99);
}

function hasPositivePrice(value) {
  return toNumber(value) > 0;
}

function hasProductVariants(product) {
  return (
    Array.isArray(product?.variants) &&
    product.variants.length > 0
  );
}

function getQuantity(value) {
  return Math.max(Math.trunc(toNumber(value, 1)), 1);
}

export function normalizePriceType(value) {
  return String(value || "regular").trim().toLowerCase() === "partner"
    ? "partner"
    : "regular";
}

function isPartnerValue(value) {
  return String(value || "").trim().toUpperCase() === "PARTNER";
}

function isApprovedValue(value) {
  return String(value || "").trim().toUpperCase() === "APPROVED";
}

export function isApprovedPartner(user) {
  return (
    isPartnerValue(user?.customerType) &&
    isApprovedValue(user?.partnerStatus)
  );
}

// ---------- Price calculation ----------

export function calcFinalPrice(price = 0, discountPercent = 0) {
  const safePrice = nonNegativeNumber(price);
  const safeDiscount = normalizeDiscount(discountPercent);

  if (safeDiscount === 0) return safePrice;

  return Math.round(safePrice * (1 - safeDiscount / 100));
}

/**
 * مطابق منطق priceRange در مدل فعلی:
 * - قیمت مثبت تنوع در اولویت است.
 * - قیمت صفر یا خالی تنوع از قیمت محصول مادر استفاده می‌کند.
 * - تخفیف‌ها مخصوص خود تنوع هستند.
 * - قیمت همکار مادر به تنوع ارث نمی‌رسد.
 */
function buildVariantPricingSource(product, variant) {
  return {
    price: hasPositivePrice(variant?.price)
      ? variant.price
      : product?.price,

    discountPercent: variant?.discountPercent ?? 0,

    partnerPrice: hasPositivePrice(variant?.partnerPrice)
      ? variant.partnerPrice
      : 0,

    partnerDiscountPercent:
      variant?.partnerDiscountPercent ?? 0,
  };
}

// ---------- Regular customer ----------

export function getNormalPricing(source) {
  const basePrice = nonNegativeNumber(source?.price);
  const discountPercent = normalizeDiscount(source?.discountPercent);
  const finalPrice = calcFinalPrice(basePrice, discountPercent);

  return {
    priceType: "regular",
    basePrice,
    discountPercent,
    finalPrice,
    hasDiscount: finalPrice < basePrice,
  };
}

// ---------- Partner customer ----------

export function getPartnerPricing(source) {
  const normalPricing = getNormalPricing(source);

  const partnerBasePrice = nonNegativeNumber(source?.partnerPrice);
  const partnerDiscountPercent = normalizeDiscount(
    source?.partnerDiscountPercent
  );

  // قیمت همکار صفر یعنی استفاده از قیمت عادی پس از تخفیف.
  if (partnerBasePrice <= 0) {
    return {
      ...normalPricing,
      hasPartnerPrice: false,

      normalBasePrice: normalPricing.basePrice,
      normalDiscountPercent: normalPricing.discountPercent,
      normalFinalPrice: normalPricing.finalPrice,

      partnerBasePrice: 0,
      partnerDiscountPercent: 0,
      partnerFinalPrice: normalPricing.finalPrice,
    };
  }

  const partnerFinalPrice = calcFinalPrice(
    partnerBasePrice,
    partnerDiscountPercent
  );

  return {
    priceType: "partner",
    basePrice: partnerBasePrice,
    discountPercent: partnerDiscountPercent,
    finalPrice: partnerFinalPrice,

    // تخفیف نسبت به قیمت پایه‌ای که نمایش داده می‌شود.
    hasDiscount: partnerFinalPrice < partnerBasePrice,

    // مزیت قیمت همکار نسبت به قیمت نهایی مشتری عادی.
    hasPartnerSaving:
      partnerFinalPrice < normalPricing.finalPrice,

    hasPartnerPrice: true,

    normalBasePrice: normalPricing.basePrice,
    normalDiscountPercent: normalPricing.discountPercent,
    normalFinalPrice: normalPricing.finalPrice,

    partnerBasePrice,
    partnerDiscountPercent,
    partnerFinalPrice,
  };
}

export function getPricingForCustomer(source, user = null) {
  if (isApprovedPartner(user)) {
    return getPartnerPricing(source);
  }

  return {
    ...getNormalPricing(source),
    hasPartnerPrice: hasPositivePrice(source?.partnerPrice),
  };
}

// ---------- Simple product ----------

export function getSimpleProductPricing(product, user = null) {
  const pricing = getPricingForCustomer(product, user);

  return {
    ...pricing,

    type: "simple",
    isVariable: false,
    isRange: false,

    minFinalPrice: pricing.finalPrice,
    maxFinalPrice: pricing.finalPrice,
    minBasePrice: pricing.basePrice,
    maxBasePrice: pricing.basePrice,
    maxDiscountPercent: pricing.discountPercent,

    selectedVariant: null,
  };
}

// ---------- Variable product ----------

export function getVariantPricing(variant, user = null) {
  return getPricingForCustomer(variant, user);
}

/**
 * برای نمایش بازه، قیمت خط‌خورده باید متعلق به همان تنوعی باشد
 * که کمترین قیمت نهایی را دارد.
 */
function findCheapestVariant(variants) {
  return variants.reduce((cheapest, variant) => {
    if (!cheapest || variant.finalPrice < cheapest.finalPrice) {
      return variant;
    }

    return cheapest;
  }, null);
}

export function getProductPricing(
  product,
  selectedVariant = null,
  user = null
) {
  if (!hasProductVariants(product)) {
    return getSimpleProductPricing(product, user);
  }

  const variants = product.variants.map((variant) => {
    const source = buildVariantPricingSource(product, variant);
    const pricing = getVariantPricing(source, user);

    return {
      ...variant,
      ...pricing,
    };
  });

  // شناسه می‌تواند به‌صورت خود تنوع یا رشته ارسال شود.
  const selectedId =
    selectedVariant && typeof selectedVariant === "object"
      ? selectedVariant._id
      : selectedVariant;

  const active =
    selectedId != null
      ? variants.find(
          (variant) =>
            variant._id != null &&
            String(variant._id) === String(selectedId)
        )
      : null;

  const fallback =
    variants.find(
      (variant) =>
        variant.isDefault && toNumber(variant.stock) > 0
    ) ||
    variants.find((variant) => toNumber(variant.stock) > 0) ||
    variants.find((variant) => variant.isDefault) ||
    variants[0];

  const current = active || fallback;

  // مانند نسخه قبلی، بازه شامل تنوع‌های ارسال‌شده به تابع است.
  // برای بازهٔ محصولات موجود، ورودی را پیش از فراخوانی فیلتر کنید.
  const cheapest = findCheapestVariant(variants);

  const finalPrices = variants.map((variant) => variant.finalPrice);
  const basePrices = variants.map((variant) => variant.basePrice);
  const discounts = variants.map((variant) => variant.discountPercent);

  const minFinalPrice = Math.min(...finalPrices);
  const maxFinalPrice = Math.max(...finalPrices);

  // اگر تنوع مشخصی انتخاب شده، قیمت همان تنوع نمایش داده شود.
  // در حالت کارت محصول، مبنای نمایش ارزان‌ترین تنوع است.
  const displayPricing = active || cheapest;

  return {
    type: "variable",
    isVariable: true,

    priceType: displayPricing.priceType,
    basePrice: displayPricing.basePrice,
    finalPrice: displayPricing.finalPrice,
    discountPercent: displayPricing.discountPercent,
    hasDiscount: displayPricing.hasDiscount,
    hasPartnerPrice: displayPricing.hasPartnerPrice,
    hasPartnerSaving: Boolean(displayPricing.hasPartnerSaving),

    isRange: !active && minFinalPrice !== maxFinalPrice,

    // هنگام انتخاب، مانع نمایش قیمت تنوع دیگر در ProductPrice می‌شود.
    minFinalPrice: active ? active.finalPrice : minFinalPrice,
    maxFinalPrice: active ? active.finalPrice : maxFinalPrice,

    // این مقدار عمداً قیمت پایهٔ ارزان‌ترین تنوع نهایی است،
    // نه کمترین قیمت پایه میان تمام تنوع‌ها.
    minBasePrice: displayPricing.basePrice,
    minOriginalPrice: displayPricing.basePrice,

    maxBasePrice: active
      ? active.basePrice
      : Math.max(...basePrices),

    maxDiscountPercent: active
      ? active.discountPercent
      : Math.max(...discounts),

    selectedVariant: current,
  };
}

// ---------- Order snapshot ----------

/**
 * فقط با محصول خوانده‌شده از دیتابیس و کاربر احراز هویت‌شده
 * در بک‌اند فراخوانی شود.
 *
 * کنترل تعداد درخواستی، انتشار محصول و کسر موجودی
 * باید در مسیر ثبت سفارش انجام شود.
 */
export function getOrderItemPricing(
  product,
  user = null,
  variantId = null
) {
  if (!product?._id) {
    throw new Error("PRODUCT_NOT_FOUND");
  }

  if (hasProductVariants(product)) {
    const selectedVariant =
      variantId != null
        ? product.variants.find(
            (variant) =>
              variant._id != null &&
              String(variant._id) === String(variantId)
          )
        : null;

    if (!selectedVariant) {
      throw new Error("VARIANT_NOT_FOUND");
    }

    const source = buildVariantPricingSource(
      product,
      selectedVariant
    );

    const pricing = getVariantPricing(source, user);

    return {
      productId: product._id,
      variantId: selectedVariant._id,
      variantName: selectedVariant.name,
      sku: selectedVariant.sku || product.sku || "",

      priceType: normalizePriceType(pricing.priceType),
      basePrice: pricing.basePrice,
      discountPercent: pricing.discountPercent,
      finalPrice: pricing.finalPrice,
      hasDiscount: pricing.hasDiscount,
      hasPartnerPrice: pricing.hasPartnerPrice,

      quantityAvailable: nonNegativeNumber(selectedVariant.stock),
    };
  }

  // شناسهٔ تنوع نامعتبر نباید برای محصول ساده نادیده گرفته شود.
  if (variantId != null && variantId !== "") {
    throw new Error("VARIANT_NOT_FOUND");
  }

  const pricing = getSimpleProductPricing(product, user);

  return {
    productId: product._id,
    variantId: null,
    variantName: "",
    sku: product.sku || "",

    priceType: normalizePriceType(pricing.priceType),
    basePrice: pricing.basePrice,
    discountPercent: pricing.discountPercent,
    finalPrice: pricing.finalPrice,
    hasDiscount: pricing.hasDiscount,
    hasPartnerPrice: pricing.hasPartnerPrice,

    quantityAvailable: nonNegativeNumber(
      product.stock ?? product.totalStock
    ),
  };
}

// ---------- Cart item ----------

/**
 * مقادیر snapshot اولویت دارند.
 * این تابع جایگزین قیمت‌گذاری مجدد سمت سرور هنگام پرداخت نیست.
 */
export function getCartItemPricing(item) {
  const quantity = getQuantity(item?.quantity);

  const basePrice = nonNegativeNumber(
    item?.basePrice ??
      item?.unitPrice ??
      item?.price ??
      item?.variant?.price ??
      item?.product?.price
  );

  const discountPercent = normalizeDiscount(
    item?.discountPercent ??
      item?.variant?.discountPercent ??
      item?.product?.discountPercent
  );

  const fallbackFinalPrice = calcFinalPrice(
    basePrice,
    discountPercent
  );

  const finalPrice = Math.max(
    toNumber(
      item?.finalUnitPrice ??
        item?.finalPrice ??
        item?.payablePrice ??
        fallbackFinalPrice,
      fallbackFinalPrice
    ),
    0
  );

  const calculatedTotal = finalPrice * quantity;

  const totalPrice = Math.max(
    toNumber(
      item?.totalPrice ??
        item?.lineTotal ??
        calculatedTotal,
      calculatedTotal
    ),
    0
  );

  return {
    priceType: normalizePriceType(item?.priceType),
    basePrice,
    discountPercent,
    finalPrice,
    finalUnitPrice: finalPrice,
    totalPrice,
    hasDiscount: finalPrice < basePrice,
  };
}

// ---------- Cart totals ----------

export function calculateCartTotals(cartItems = []) {
  let subtotal = 0;
  let totalDiscount = 0;
  let totalPayable = 0;
  let partnerItemsCount = 0;

  const items = Array.isArray(cartItems)
    ? cartItems.filter(Boolean)
    : [];

  for (const item of items) {
    const pricing = getCartItemPricing(item);
    const quantity = getQuantity(item.quantity);

    const lineSubtotal = pricing.basePrice * quantity;

    // مبلغ صفر معتبر است؛ با || جایگزین نشود.
    const lineTotal = pricing.totalPrice;

    subtotal += lineSubtotal;
    totalPayable += lineTotal;
    totalDiscount += Math.max(lineSubtotal - lineTotal, 0);

    if (pricing.priceType === "partner") {
      partnerItemsCount += quantity;
    }
  }

  return {
    subtotal,
    totalDiscount,
    itemsDiscount: totalDiscount,
    totalPrice: totalPayable,
    totalPayable,
    partnerItemsCount,
    hasPartnerPricing: partnerItemsCount > 0,
  };
}