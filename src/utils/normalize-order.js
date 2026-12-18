function toNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function getOrderPricing(order) {
  const pricing = order?.pricing || {};

  const totalPrice = toNumber(pricing.totalPrice);
  const totalPayable = toNumber(
    pricing.totalPayable ?? pricing.totalPrice,
    totalPrice
  );

  return {
    subtotal: toNumber(pricing.subtotal),
    itemsDiscount: toNumber(pricing.itemsDiscount),
    couponDiscount: toNumber(pricing.couponDiscount),
    shippingCost: toNumber(pricing.shippingCost),
    tax: toNumber(pricing.tax),
    totalPrice,
    totalPayable,
  };
}

function getPaymentAmount(order, pricing) {
  return toNumber(
    order?.payment?.amount ?? pricing.totalPayable ?? pricing.totalPrice,
    0
  );
}

export function normalizeOrder(order) {
  if (!order) return null;

  const pricing = getOrderPricing(order);
  const items = Array.isArray(order.items) ? order.items : [];

  const normalizedItems = items.map((item, index) => {
    const priceType = item.priceType || item.pricing?.priceType || "regular";

    return {
      _id: item._id || `${item.product || "item"}-${index}`,
      product: item.product,
      quantity: toNumber(item.quantity, 1),
      unitPrice: toNumber(item.unitPrice),
      discountPercent: toNumber(item.discountPercent),
      finalUnitPrice: toNumber(item.finalUnitPrice),
      totalPrice: toNumber(item.totalPrice),
      priceType,

      productSnapshot: {
        title: item.productSnapshot?.title || "",
        slug: item.productSnapshot?.slug || "",
        thumbnail: item.productSnapshot?.thumbnail || "",
        sku: item.productSnapshot?.sku || "",
      },

      variant: {
        variantId: item.variant?.variantId || null,
        name: item.variant?.name || "",
        sku: item.variant?.sku || "",
        image: item.variant?.image || "",
      },
    };
  });

  const partnerItemsCount =
    order.partnerItemsCount ??
    normalizedItems.filter((item) => item.priceType === "partner").length;

  const hasPartnerPricing =
    order.hasPartnerPricing ?? partnerItemsCount > 0;

  return {
    _id: order._id,
    orderNumber: order.orderNumber || order._id,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,

    status: order.orderStatus || "pending",
    totalItems: toNumber(order.totalItems),
    partnerItemsCount,
    hasPartnerPricing,

    pricing,

    payment: {
      method: order.payment?.method || "",
      gateway: order.payment?.gateway || "",
      status: order.payment?.status || "unpaid",
      amount: getPaymentAmount(order, pricing),
      authority: order.payment?.authority || "",
      refId: order.payment?.refId || "",
      cardPan: order.payment?.cardPan || "",
      message: order.payment?.message || "",
      paidAt: order.payment?.paidAt || null,
    },

    shippingAddress: {
      recipientName: order.shippingAddress?.recipientName || "",
      recipientPhone: order.shippingAddress?.recipientPhone || "",
      province: order.shippingAddress?.province || "",
      city: order.shippingAddress?.city || "",
      address: order.shippingAddress?.address || "",
      postalCode: order.shippingAddress?.postalCode || "",
      plaque: order.shippingAddress?.plaque || "",
      unit: order.shippingAddress?.unit || "",
    },

    shippingMethod: {
      methodName: order.shippingMethod?.methodName || "",
      cost: toNumber(order.shippingMethod?.cost),
      estimatedDays: order.shippingMethod?.estimatedDays || null,
      trackingNumber: order.shippingMethod?.trackingNumber || "",
      trackingUrl: order.shippingMethod?.trackingUrl || "",
      shippedAt: order.shippingMethod?.shippedAt || null,
      deliveredAt: order.shippingMethod?.deliveredAt || null,
    },

    coupon: {
      code: order.coupon?.code || "",
      discountPercent: toNumber(order.coupon?.discountPercent),
      discountAmount: toNumber(order.coupon?.discountAmount),
      maxDiscount: toNumber(order.coupon?.maxDiscount),
    },

    customerNote: order.customerNote || "",
    adminNote: order.adminNote || "",
    cancelledAt: order.cancelledAt || null,
    cancelReason: order.cancelReason || "",

    user: order.user
      ? {
          _id: order.user?._id || "",
          name: order.user?.name || "",
          phone: order.user?.phone || "",
          email: order.user?.email || "",
        }
      : null,

    items: normalizedItems,
  };
}

export function normalizeOrders(orders = []) {
  if (!Array.isArray(orders)) return [];
  return orders.map(normalizeOrder).filter(Boolean);
}
