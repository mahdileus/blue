export function calculateCouponDiscount({ coupon, subtotal }) {
  if (!coupon) {
    return {
      valid: false,
      message: "Coupon not found",
      discountAmount: 0,
    };
  }

  const now = new Date();

  if (!coupon.isActive) {
    return {
      valid: false,
      message: "Coupon is inactive",
      discountAmount: 0,
    };
  }

  if (coupon.validFrom && now < new Date(coupon.validFrom)) {
    return {
      valid: false,
      message: "Coupon is not active yet",
      discountAmount: 0,
    };
  }

  if (coupon.validUntil && now > new Date(coupon.validUntil)) {
    return {
      valid: false,
      message: "Coupon has expired",
      discountAmount: 0,
    };
  }

  if (
    coupon.usageLimit !== null &&
    coupon.usageLimit !== undefined &&
    coupon.usedCount >= coupon.usageLimit
  ) {
    return {
      valid: false,
      message: "Coupon usage limit reached",
      discountAmount: 0,
    };
  }

  if (subtotal < Number(coupon.minOrderAmount || 0)) {
    return {
      valid: false,
      message: "Order amount is below coupon minimum",
      discountAmount: 0,
    };
  }

  let discountAmount = 0;

  if (coupon.discountType === "fixed") {
    discountAmount = Number(coupon.discountValue || 0);
  }

  if (coupon.discountType === "percentage") {
    discountAmount =
      (subtotal * Number(coupon.discountValue || 0)) / 100;

    if (
      coupon.maxDiscount !== null &&
      coupon.maxDiscount !== undefined
    ) {
      discountAmount = Math.min(
        discountAmount,
        Number(coupon.maxDiscount)
      );
    }
  }

  discountAmount = Math.max(0, Math.floor(discountAmount));
  discountAmount = Math.min(discountAmount, subtotal);

  return {
    valid: true,
    message: "Coupon is valid",
    discountAmount,
    coupon: {
      _id: coupon._id,
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      minOrderAmount: coupon.minOrderAmount,
      maxDiscount: coupon.maxDiscount,
    },
  };
}
