"use client";

import { useQuery } from "@tanstack/react-query";

import { getMyOrders, getOrderDetails } from "@/lib/api/orders";
import { orderKeys } from "@/lib/queryKeys/orders";

function toNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function calculateFinalUnitPrice(item) {
  const price = toNumber(item?.unitPrice ?? item?.price);
  const discountPercent = toNumber(item?.discountPercent);

  return Math.max(price * (1 - discountPercent / 100), 0);
}

function normalizeOrderItem(item) {
  const unitPrice = toNumber(item?.unitPrice ?? item?.price);
  const quantity = toNumber(item?.quantity, 1);
  const discountPercent = toNumber(item?.discountPercent);
  const finalUnitPrice = toNumber(
    item?.finalUnitPrice,
    calculateFinalUnitPrice({
      ...item,
      unitPrice,
      discountPercent,
    })
  );

  return {
    ...item,
    priceType: item?.priceType === "partner" ? "partner" : "regular",
    unitPrice,
    price: toNumber(item?.price, unitPrice),
    discountPercent,
    finalUnitPrice,
    totalPrice: toNumber(item?.totalPrice, finalUnitPrice * quantity),
  };
}

function normalizeOrder(order) {
  if (!order) return null;

  const items = Array.isArray(order.items)
    ? order.items.map(normalizeOrderItem)
    : [];

  const subtotal = toNumber(
    order?.pricing?.subtotal,
    items.reduce((sum, item) => {
      return sum + toNumber(item.unitPrice) * toNumber(item.quantity);
    }, 0)
  );

  const itemsDiscount = toNumber(
    order?.pricing?.itemsDiscount,
    items.reduce((sum, item) => {
      const quantity = toNumber(item.quantity);
      const unitPrice = toNumber(item.unitPrice);
      const finalUnitPrice = toNumber(item.finalUnitPrice);

      return sum + Math.max(unitPrice - finalUnitPrice, 0) * quantity;
    }, 0)
  );

  const couponDiscount = toNumber(
    order?.pricing?.couponDiscount ?? order?.couponDiscount
  );

  const shippingCost = toNumber(
    order?.pricing?.shippingCost ??
      order?.shippingCost ??
      order?.shippingMethod?.cost
  );

  const tax = toNumber(order?.pricing?.tax ?? order?.tax);

  const totalPrice = toNumber(
    order?.pricing?.totalPrice ?? order?.totalPrice,
    Math.max(subtotal - itemsDiscount - couponDiscount, 0) +
      shippingCost +
      tax
  );

  const totalPayable = toNumber(
    order?.pricing?.totalPayable ??
      order?.totalPayable ??
      order?.payment?.amount,
    totalPrice
  );

  const partnerItemsCount = toNumber(
    order?.partnerItemsCount,
    items.reduce((sum, item) => {
      if (item.priceType !== "partner") return sum;
      return sum + toNumber(item.quantity);
    }, 0)
  );

  const hasPartnerPricing =
    order?.hasPartnerPricing ?? partnerItemsCount > 0;

  return {
    ...order,
    items,

    partnerItemsCount,
    hasPartnerPricing,

    pricing: {
      subtotal,
      itemsDiscount,
      couponDiscount,
      shippingCost,
      tax,
      totalPrice,
      totalPayable,
      ...order.pricing,
    },

    payment: {
      ...order.payment,
      amount: toNumber(order?.payment?.amount, totalPayable),
    },
  };
}

function normalizeOrdersResponse(response) {
  const data = response?.data || response || null;

  if (!data) {
    return {
      orders: [],
      pagination: null,
      raw: null,
    };
  }

  if (Array.isArray(data)) {
    return {
      orders: data.map(normalizeOrder).filter(Boolean),
      pagination: null,
      raw: data,
    };
  }

  if (Array.isArray(data.orders)) {
    return {
      orders: data.orders.map(normalizeOrder).filter(Boolean),
      pagination: data.pagination || null,
      raw: data,
    };
  }

  if (Array.isArray(data.items)) {
    return {
      orders: data.items.map(normalizeOrder).filter(Boolean),
      pagination: data.pagination || null,
      raw: data,
    };
  }

  return {
    orders: [],
    pagination: data.pagination || null,
    raw: data,
  };
}

function normalizeOrderDetailsResponse(response) {
  const data = response?.data || response || null;

  if (!data) {
    return null;
  }

  return normalizeOrder(data.order || data);
}

export function useOrders(params = {}) {
  const ordersQuery = useQuery({
    queryKey: orderKeys.list(params),
    queryFn: () => getMyOrders(params),
    select: normalizeOrdersResponse,
  });

  return {
    orders: ordersQuery.data?.orders || [],
    pagination: ordersQuery.data?.pagination || null,
    raw: ordersQuery.data?.raw || null,

    isLoading: ordersQuery.isLoading,
    isFetching: ordersQuery.isFetching,
    isError: ordersQuery.isError,
    error: ordersQuery.error,
    refetch: ordersQuery.refetch,
  };
}

export function useOrderDetails(orderId) {
  const orderQuery = useQuery({
    queryKey: orderKeys.detail(orderId),
    queryFn: () => getOrderDetails(orderId),
    enabled: Boolean(orderId),
    select: normalizeOrderDetailsResponse,
  });

  return {
    order: orderQuery.data || null,

    isLoading: orderQuery.isLoading,
    isFetching: orderQuery.isFetching,
    isError: orderQuery.isError,
    error: orderQuery.error,
    refetch: orderQuery.refetch,
  };
}
