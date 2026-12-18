"use client";

import { useCallback, useEffect, useMemo } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useCart } from "@/hooks/useCart";
import { useAddresses } from "@/hooks/useAddresses";
import { useShippingMethods } from "@/hooks/useShippingMethods";
import { useCouponValidation } from "@/hooks/useCouponValidation";

import { useCheckoutStore } from "@/stores/useCheckoutStore";

import { createOrder as createOrderApi } from "@/lib/api/orders";
import { initPayment } from "@/lib/api/payments";

import { cartKeys } from "@/lib/queryKeys/cart";
import { orderKeys } from "@/lib/queryKeys/orders";

function toNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function normalizeId(value) {
  if (!value) return null;

  if (typeof value === "string") return value;

  if (typeof value === "object") {
    return value._id?.toString?.() || value.id?.toString?.() || null;
  }

  return value.toString?.() || null;
}

function normalizeOrderResponse(response) {
  return (
    response?.data?.order ||
    response?.data ||
    response?.order ||
    response ||
    null
  );
}

function normalizePaymentResponse(response) {
  return response?.data || response?.payment || response || null;
}
function normalizeShippingMethodPayload(method) {
  if (!method || typeof method !== "object") {
    return {
      methodName: "",
      cost: 0,
      estimatedDays: null,
    };
  }

  const methodName =
    method.methodName ||
    method.name ||
    method.title ||
    method.label ||
    "";

  const cost = toNumber(
    method.cost ?? method.price ?? method.amount ?? method.shippingCost ?? 0
  );

  const estimatedDaysRaw =
    method.estimatedDays ?? method.deliveryDays ?? method.days ?? null;

  const estimatedDays = Number(estimatedDaysRaw);

  return {
    methodName: String(methodName).trim(),
    cost: Math.max(cost, 0),
    estimatedDays: Number.isFinite(estimatedDays) ? estimatedDays : null,
  };
}

export function useCheckout() {
  const queryClient = useQueryClient();

  const {
    hydrated: isCheckoutHydrated,

    currentStep,
    setCurrentStep,

    selectedAddressId,
    setSelectedAddressId,

    selectedShippingMethodId,
    setSelectedShippingMethodId,

    paymentMethod,
    setPaymentMethod,

    paymentGateway,
    setPaymentGateway,

    couponCode,
    setCouponCode,

    note,
    setNote,

    resetCheckout,
  } = useCheckoutStore();

  const {
    cart,
    items = [],
    summary,
    isLoading: isCartLoading,
    isFetching: isCartFetching,
  } = useCart();

  const {
    addresses = [],
    isLoading: isAddressesLoading,
    isFetching: isAddressesFetching,
  } = useAddresses();

  const {
    shippingMethods = [],
    isLoading: isShippingLoading,
    isFetching: isShippingFetching,
  } = useShippingMethods(selectedAddressId);

  const {
    appliedCoupon,
    discountAmount,
    finalTotal: couponFinalTotal,
    applyCoupon,
    clearCoupon,
    isValidating: isCouponValidating,
    error: couponError,
  } = useCouponValidation();

  useEffect(() => {
    if (!isCheckoutHydrated) return;
    if (selectedAddressId) return;
    if (!addresses?.length) return;

    const defaultAddress =
      addresses.find((address) => address.isDefault) || addresses[0];

    setSelectedAddressId(defaultAddress?._id || null);
  }, [
    isCheckoutHydrated,
    addresses,
    selectedAddressId,
    setSelectedAddressId,
  ]);

  useEffect(() => {
    if (!isCheckoutHydrated) return;
    if (!selectedAddressId) return;
    if (!addresses?.length) return;

    const exists = addresses.some(
      (address) => String(address._id) === String(selectedAddressId)
    );

    if (!exists) {
      const defaultAddress =
        addresses.find((address) => address.isDefault) || addresses[0];

      setSelectedAddressId(defaultAddress?._id || null);
    }
  }, [
    isCheckoutHydrated,
    addresses,
    selectedAddressId,
    setSelectedAddressId,
  ]);

  useEffect(() => {
    if (!isCheckoutHydrated) return;
    if (selectedShippingMethodId) return;
    if (!shippingMethods?.length) return;

    setSelectedShippingMethodId(shippingMethods[0]?._id || null);
  }, [
    isCheckoutHydrated,
    shippingMethods,
    selectedShippingMethodId,
    setSelectedShippingMethodId,
  ]);

  useEffect(() => {
    if (!isCheckoutHydrated) return;
    if (!selectedShippingMethodId) return;
    if (!shippingMethods?.length) return;

    const exists = shippingMethods.some(
      (method) => String(method._id) === String(selectedShippingMethodId)
    );

    if (!exists) {
      setSelectedShippingMethodId(shippingMethods[0]?._id || null);
    }
  }, [
    isCheckoutHydrated,
    shippingMethods,
    selectedShippingMethodId,
    setSelectedShippingMethodId,
  ]);

  useEffect(() => {
    if (couponCode?.trim()) return;
    if (!appliedCoupon) return;

    clearCoupon();
  }, [couponCode, appliedCoupon, clearCoupon]);

  const selectedAddress = useMemo(() => {
    const addressId = normalizeId(selectedAddressId);
    if (!addressId) return null;

    return (
      addresses.find((address) => String(address._id) === String(addressId)) ||
      null
    );
  }, [addresses, selectedAddressId]);

  const selectedShippingMethod = useMemo(() => {
    const shippingMethodId = normalizeId(selectedShippingMethodId);
    if (!shippingMethodId) return null;

    return (
      shippingMethods.find(
        (method) => String(method._id) === String(shippingMethodId)
      ) || null
    );
  }, [shippingMethods, selectedShippingMethodId]);

  const shippingCost = useMemo(() => {
    return toNumber(
      selectedShippingMethod?.cost ?? selectedShippingMethod?.price ?? 0
    );
  }, [selectedShippingMethod]);

  const pricing = summary?.pricing || {};

  const subtotal = toNumber(
    pricing.subtotal ?? summary?.subtotal ?? cart?.pricing?.subtotal ?? 0
  );

  const itemsDiscount = toNumber(
    pricing.itemsDiscount ??
      summary?.itemsDiscount ??
      cart?.pricing?.itemsDiscount ??
      0
  );

  const serverCouponDiscount = toNumber(
    pricing.couponDiscount ??
      summary?.couponDiscount ??
      cart?.pricing?.couponDiscount ??
      0
  );

  const couponDiscount = toNumber(
    discountAmount ?? serverCouponDiscount ?? 0
  );

  const cartTotalPrice = toNumber(
    pricing.totalPrice ??
      summary?.totalPrice ??
      cart?.pricing?.totalPrice ??
      summary?.total ??
      0
  );

  const cartTotalPayable = toNumber(
    pricing.totalPayable ??
      summary?.totalPayable ??
      cart?.pricing?.totalPayable ??
      cartTotalPrice
  );

  const partnerItemsCount = toNumber(
    summary?.partnerItemsCount ?? cart?.partnerItemsCount ?? 0
  );

  const hasPartnerPricing = Boolean(
    summary?.hasPartnerPricing ?? cart?.hasPartnerPricing ?? partnerItemsCount > 0
  );

  const finalTotal = useMemo(() => {
    // فقط برای نمایش UI است؛ مبلغ معتبر نهایی باید در سرور محاسبه شود.
    if (couponFinalTotal !== null && couponFinalTotal !== undefined) {
      return Math.max(toNumber(couponFinalTotal) + shippingCost, 0);
    }

    const baseTotal =
      cartTotalPayable > 0
        ? cartTotalPayable
        : Math.max(cartTotalPrice - couponDiscount, 0);

    return Math.max(baseTotal + shippingCost, 0);
  }, [
    couponFinalTotal,
    shippingCost,
    cartTotalPayable,
    cartTotalPrice,
    couponDiscount,
  ]);

  const canSubmitOrder = useMemo(() => {
    return (
      isCheckoutHydrated &&
      Array.isArray(items) &&
      items.length > 0 &&
      Boolean(selectedAddressId) &&
      Boolean(selectedShippingMethodId) &&
      Boolean(paymentMethod) &&
      (paymentMethod !== "online" || Boolean(paymentGateway))
    );
  }, [
    isCheckoutHydrated,
    items,
    selectedAddressId,
    selectedShippingMethodId,
    paymentMethod,
    paymentGateway,
  ]);

const buildOrderPayload = useCallback(() => {
  return {
    addressId: normalizeId(selectedAddressId),
    shippingMethodId: normalizeId(selectedShippingMethodId),
    shippingMethod: normalizeShippingMethodPayload(selectedShippingMethod),
    paymentMethod,
    paymentGateway: paymentMethod === "online" ? paymentGateway : undefined,
    couponCode: couponCode?.trim() || undefined,
    customerNote: note?.trim() || "",
  };
}, [
  selectedAddressId,
  selectedShippingMethodId,
  selectedShippingMethod,
  paymentMethod,
  paymentGateway,
  couponCode,
  note,
]);


  const placeOrderMutation = useMutation({
    mutationFn: createOrderApi,
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({
        queryKey: orderKeys.all,
      });

      if (variables?.paymentMethod === "cod") {
        await queryClient.invalidateQueries({
          queryKey: cartKeys.all,
        });

        resetCheckout();
        clearCoupon();
      }
    },
  });

  const initPaymentMutation = useMutation({
    mutationFn: initPayment,
  });

  const handleApplyCoupon = async () => {
    return applyCoupon({
      code: couponCode,
      cartTotal: cartTotalPayable || cartTotalPrice || subtotal,
      items,
      shippingMethodId: selectedShippingMethodId,
    });
  };

  const handleClearCoupon = () => {
    setCouponCode("");
    clearCoupon();
  };

  const placeOrder = async () => {
    if (!items?.length) {
      throw new Error("سبد خرید خالی است");
    }

    if (!selectedAddressId) {
      throw new Error("آدرس ارسال را انتخاب کنید");
    }

    if (!selectedShippingMethodId) {
      throw new Error("روش ارسال را انتخاب کنید");
    }

    if (!paymentMethod) {
      throw new Error("روش پرداخت را انتخاب کنید");
    }

    if (paymentMethod === "online" && !paymentGateway) {
      throw new Error("درگاه پرداخت را انتخاب کنید");
    }

    const payload = buildOrderPayload();

    const orderResponse = await placeOrderMutation.mutateAsync(payload);
    const order = normalizeOrderResponse(orderResponse);

    if (!order?._id) {
      throw new Error("شناسه سفارش دریافت نشد");
    }

    if (paymentMethod === "online") {
      const paymentResponse = await initPaymentMutation.mutateAsync({
        orderId: order._id,
        gateway: paymentGateway,
      });

      const paymentData = normalizePaymentResponse(paymentResponse);

      if (!paymentData?.paymentUrl) {
        throw new Error("لینک پرداخت دریافت نشد");
      }

      window.location.href = paymentData.paymentUrl;
      return order;
    }

    return order;
  };

  const createdOrder = useMemo(() => {
    return placeOrderMutation.data
      ? normalizeOrderResponse(placeOrderMutation.data)
      : null;
  }, [placeOrderMutation.data]);

  return {
    cart,
    items,
    summary,

    addresses,
    shippingMethods,

    currentStep,
    setCurrentStep,

    selectedAddressId,
    setSelectedAddressId,
    selectedAddress,

    selectedShippingMethodId,
    setSelectedShippingMethodId,
    selectedShippingMethod,

    paymentMethod,
    setPaymentMethod,

    paymentGateway,
    setPaymentGateway,

    couponCode,
    setCouponCode,
    appliedCoupon,
    couponDiscount,
    applyCoupon: handleApplyCoupon,
    clearCoupon: handleClearCoupon,
    couponError,

    note,
    setNote,

    shippingCost,
    subtotal,
    itemsDiscount,
    cartTotalPrice,
    cartTotalPayable,
    finalTotal,

    partnerItemsCount,
    hasPartnerPricing,

    canSubmitOrder,

    buildOrderPayload,
    placeOrder,
    createdOrder,

    resetCheckout,

    isCheckoutHydrated,

    isLoading:
      !isCheckoutHydrated ||
      isCartLoading ||
      isAddressesLoading ||
      isShippingLoading,

    isFetching:
      isCartFetching ||
      isAddressesFetching ||
      isShippingFetching,

    isCouponValidating,
    isPlacingOrder:
      placeOrderMutation.isPending || initPaymentMutation.isPending,
    placeOrderError: placeOrderMutation.error || initPaymentMutation.error,
  };
}
