"use client";

import { useEffect, useMemo } from "react";

import {
  useIsMutating,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { cartKeys } from "@/lib/queryKeys/cart";

import {
  getCart as getCartApi,
  addToCart as addToCartApi,
  updateCartItem as updateCartItemApi,
  removeCartItem as removeCartItemApi,
  clearCart as clearCartApi,
  syncCart as syncCartApi,
} from "@/lib/api/cart";

import { useCartStore } from "@/stores/useCartStore";

import {
  calcFinalPrice,
  toNumber,
} from "@/utils/productPricing";

// ---------- Constants ----------

const CART_MUTATION_KEY = ["cart-write"];
const EMPTY_ITEMS = [];

// ---------- Helpers ----------

function normalizeCartResponse(response) {
  const data = response?.data ?? response;

  if (data?.success === false || data?.error) {
    throw new Error(
      data.message || data.error || "عملیات سبد خرید ناموفق بود."
    );
  }

  return data ?? null;
}

function requireCartResponse(response) {
  const cart = normalizeCartResponse(response);

  if (!cart || !Array.isArray(cart.items)) {
    throw new Error("پاسخ دریافتی سبد خرید معتبر نیست.");
  }

  return cart;
}

function normalizeId(value) {
  if (!value) return null;

  if (typeof value === "string") {
    return value.trim() || null;
  }

  if (typeof value === "object") {
    if (value._id && value._id !== value) {
      return normalizeId(value._id);
    }

    if (typeof value.id === "string") {
      return normalizeId(value.id);
    }

    if (typeof value.toHexString === "function") {
      return value.toHexString();
    }
  }

  return null;
}

function getProductId(item) {
  return normalizeId(item?.productId ?? item?.product);
}

function getVariantId(item) {
  return normalizeId(
    item?.variantId ??
      item?.variant?.variantId ??
      item?.variant?._id
  );
}

function requireQuantity(value, fallback) {
  const raw = value ?? fallback;

  if (
    !["string", "number"].includes(typeof raw) ||
    (typeof raw === "string" && !raw.trim())
  ) {
    throw new Error("تعداد محصول نامعتبر است.");
  }

  const quantity = Number(raw);

  if (!Number.isSafeInteger(quantity) || quantity < 1) {
    throw new Error(
      "تعداد باید عدد صحیح و بزرگ‌تر از صفر باشد."
    );
  }

  return quantity;
}

function countQuantity(value) {
  const quantity = Number(value);

  return Number.isSafeInteger(quantity) && quantity > 0
    ? quantity
    : 0;
}

function requireItemId(value) {
  const id = normalizeId(value);

  if (!id) {
    throw new Error("شناسه آیتم سبد خرید ارسال نشده است.");
  }

  return id;
}

function normalizeAddPayload(item) {
  const productId = getProductId(item);

  if (!productId) {
    throw new Error("شناسه محصول ارسال نشده است.");
  }

  return {
    productId,
    variantId: getVariantId(item),
    quantity: requireQuantity(item?.quantity, 1),
  };
}

function normalizeSyncItem(item) {
  const productId = getProductId(item);
  const variantId = getVariantId(item);
  const quantity = countQuantity(item?.quantity);

  if (!productId || !quantity) return null;

  return {
    product: productId,
    quantity,
    variant: variantId ? { variantId } : null,
  };
}

function currentSessionMatches(sessionId) {
  return useCartStore.getState().sessionId === sessionId;
}

// ---------- Receive cart ----------

export function useServerCart() {
  const sessionId = useCartStore((state) => state.sessionId);
  const hydrated = useCartStore((state) => state.hydrated);

  const pendingMutations = useIsMutating({
    mutationKey: CART_MUTATION_KEY,
  });

  const query = useQuery({
    queryKey: cartKeys.detail(sessionId),

    queryFn: async () =>
      requireCartResponse(await getCartApi(sessionId)),

    enabled:
      hydrated &&
      Boolean(sessionId) &&
      pendingMutations === 0,

    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",

    refetchInterval: 60_000,
    refetchIntervalInBackground: false,

    retry: 1,
  });

  useEffect(() => {
    if (
      !hydrated ||
      pendingMutations > 0 ||
      query.isFetching ||
      query.isError ||
      !query.data ||
      !currentSessionMatches(sessionId)
    ) {
      return;
    }

    useCartStore.getState().setServerCart(query.data);
  }, [
    hydrated,
    sessionId,
    pendingMutations,
    query.data,
    query.dataUpdatedAt,
    query.isFetching,
    query.isError,
  ]);

  useEffect(() => {
    if (
      query.isError &&
      currentSessionMatches(sessionId)
    ) {
      useCartStore.getState().markStale();
    }
  }, [query.isError, sessionId]);

  return query;
}

// ---------- Shared mutation lifecycle ----------

/**
 * عملیات نوشتن سبد در همین کلاینت به‌ترتیب اجرا می‌شوند.
 * این صف جایگزین کنترل هم‌زمانی سمت سرور نیست.
 */
function useCartMutation(execute) {
  const queryClient = useQueryClient();

  const sessionId = useCartStore((state) => state.sessionId);
  const hydrated = useCartStore((state) => state.hydrated);

  return useMutation({
    mutationKey: CART_MUTATION_KEY,
    scope: { id: "cart-write" },
    retry: false,

    onMutate: async () => {
      if (!hydrated || !sessionId) {
        throw new Error(
          "سبد خرید هنوز آماده نیست؛ چند لحظه دیگر تلاش کنید."
        );
      }

      useCartStore.getState().markStale();

      await queryClient.cancelQueries({
        queryKey: cartKeys.all,
      });

      return { sessionId };
    },

    mutationFn: async (variables) => {
      if (
        !hydrated ||
        !sessionId ||
        !currentSessionMatches(sessionId)
      ) {
        throw new Error(
          "نشست سبد تغییر کرده است؛ دوباره تلاش کنید."
        );
      }

      return execute(variables, sessionId);
    },

    onSuccess: async (result, _variables, context) => {
      const requestSessionId = context?.sessionId;

      if (!currentSessionMatches(requestSessionId)) return;

      const response = result?.response ?? result;
      const cart = normalizeCartResponse(response);

      // پاسخ ناقص با قیمت یا آیتم ساختگی جایگزین نمی‌شود.
      // در onSettled سبد کامل دوباره دریافت می‌شود.
      if (!cart || !Array.isArray(cart.items)) return;

      await queryClient.cancelQueries({
        queryKey: cartKeys.detail(requestSessionId),
        exact: true,
      });

      if (!currentSessionMatches(requestSessionId)) return;

      queryClient.setQueryData(
        cartKeys.detail(requestSessionId),
        cart
      );

      useCartStore.getState().setServerCart(cart);
    },

    onError: (_error, _variables, context) => {
      if (currentSessionMatches(context?.sessionId)) {
        useCartStore.getState().markStale();
      }
    },

    onSettled: async (_data, _error, _variables, context) => {
      if (!currentSessionMatches(context?.sessionId)) return;

      // بعد از آخرین عملیات صف، پاسخ کامل دوباره دریافت شود.
      if (
        queryClient.isMutating({
          mutationKey: CART_MUTATION_KEY,
        }) === 1
      ) {
        await queryClient.invalidateQueries({
          queryKey: cartKeys.all,
        });
      }
    },
  });
}

// ---------- Add ----------

export function useAddToCart() {
  return useCartMutation(async (payload, sessionId) => {
    const response = await addToCartApi({
      ...normalizeAddPayload(payload),
      sessionId,
    });

    normalizeCartResponse(response);

    return response;
  });
}

// ---------- Update quantity ----------

export function useUpdateCartItem() {
  return useCartMutation(async (payload, sessionId) => {
    const itemId = requireItemId(payload?.itemId);
    const quantity = requireQuantity(payload?.quantity);

    const response = await updateCartItemApi(itemId, {
      quantity,
      sessionId,
    });

    normalizeCartResponse(response);

    // ساختار خروجی قبلی هوک حفظ شده است.
    return {
      response,
      itemId,
      productId: normalizeId(payload?.productId),
      variantId: normalizeId(payload?.variantId),
      quantity,
    };
  });
}

// ---------- Remove ----------

export function useRemoveFromCart() {
  return useCartMutation(async (payload, sessionId) => {
    const itemId = requireItemId(payload?.itemId);

    const response = await removeCartItemApi(itemId, {
      sessionId,
    });

    normalizeCartResponse(response);

    return {
      response,
      itemId,
      productId: normalizeId(payload?.productId),
      variantId: normalizeId(payload?.variantId),
    };
  });
}

// ---------- Clear ----------

export function useClearCart() {
  return useCartMutation(async (_variables, sessionId) => {
    const response = await clearCartApi({ sessionId });

    normalizeCartResponse(response);

    return response;
  });
}

// ---------- Sync ----------

export function useSyncCart() {
  const mutation = useCartMutation(
    async (payload, sessionId) => {
      const items = payload.items
        .map(normalizeSyncItem)
        .filter(Boolean);

      const response = await syncCartApi({
        sessionId,
        items,
      });

      normalizeCartResponse(response);

      return response;
    }
  );

  function captureItems(payload) {
    // گرفتن snapshot در لحظه فراخوانی، پیش از اجرای درخواست.
    const source = Array.isArray(payload?.items)
      ? payload.items
      : useCartStore.getState().items;

    return {
      items: source.map((item) => ({
        productId: getProductId(item),
        variantId: getVariantId(item),
        quantity: item.quantity,
      })),
    };
  }

  return {
    ...mutation,

    mutate: (payload, options) =>
      mutation.mutate(captureItems(payload), options),

    mutateAsync: (payload, options) =>
      mutation.mutateAsync(captureItems(payload), options),
  };
}

// ---------- Cart view ----------

export function useCart() {
  const cartQuery = useServerCart();

  const pendingMutations = useIsMutating({
    mutationKey: CART_MUTATION_KEY,
  });

  const needsRefresh = useCartStore(
    (state) => state.needsRefresh
  );

  const syncIssues = useCartStore(
    (state) => state.syncIssues
  );

  const cart = cartQuery.data ?? null;

  const items = Array.isArray(cart?.items)
    ? cart.items
    : EMPTY_ITEMS;

  const unavailableItems = Array.isArray(cart?.unavailableItems)
    ? cart.unavailableItems
    : EMPTY_ITEMS;

  const summary = useMemo(() => {
    let fallbackSubtotal = 0;
    let fallbackDiscount = 0;
    let fallbackTotal = 0;
    let fallbackPartnerCount = 0;

    const fallbackItemsCount = [
      ...items,
      ...unavailableItems,
    ].reduce(
      (sum, item) => sum + countQuantity(item.quantity),
      0
    );

    for (const item of items) {
      if (
        item.isAvailable === false ||
        item.includedInTotals === false
      ) {
        continue;
      }

      const quantity = countQuantity(item.quantity);

      const basePrice = Math.max(
        toNumber(item.basePrice ?? item.price),
        0
      );

      const finalUnitPrice = Math.max(
        toNumber(
          item.finalUnitPrice ?? item.finalPrice,
          calcFinalPrice(basePrice, item.discountPercent)
        ),
        0
      );

      fallbackSubtotal += basePrice * quantity;

      fallbackDiscount +=
        Math.max(basePrice - finalUnitPrice, 0) * quantity;

      fallbackTotal += finalUnitPrice * quantity;

      if (item.priceType === "partner") {
        fallbackPartnerCount += quantity;
      }
    }

    const serverPricing = cart?.pricing || {};

    const subtotal = toNumber(
      serverPricing.subtotal ?? cart?.subtotal,
      fallbackSubtotal
    );

    const itemsDiscount = toNumber(
      serverPricing.itemsDiscount ?? cart?.itemsDiscount,
      fallbackDiscount
    );

    const couponDiscount = toNumber(
      serverPricing.couponDiscount ?? cart?.couponDiscount
    );

    const shippingCost = toNumber(
      serverPricing.shippingCost ?? cart?.shippingCost
    );

    const tax = toNumber(
      serverPricing.tax ?? cart?.tax
    );

    const totalPrice = toNumber(
      serverPricing.totalPrice ?? cart?.totalPrice,
      fallbackTotal
    );

    const fallbackPayable = Math.max(
      totalPrice - couponDiscount + shippingCost + tax,
      0
    );

    const totalPayable = toNumber(
      serverPricing.totalPayable ??
        cart?.totalPayable ??
        cart?.finalPrice ??
        cart?.total,
      fallbackPayable
    );

    const partnerItemsCount = toNumber(
      cart?.partnerItemsCount,
      fallbackPartnerCount
    );

    return {
      itemsCount: toNumber(
        cart?.totalItems ?? cart?.itemsCount,
        fallbackItemsCount
      ),

      subtotal,
      itemsDiscount,
      couponDiscount,
      shippingCost,
      tax,
      totalPrice,
      totalPayable,
      total: totalPayable,

      partnerItemsCount,

      hasPartnerPricing:
        cart?.hasPartnerPricing ??
        partnerItemsCount > 0,

      pricing: {
        subtotal,
        itemsDiscount,
        couponDiscount,
        shippingCost,
        tax,
        totalPrice,
        totalPayable,
      },
    };
  }, [cart, items, unavailableItems]);

  const hasUnavailableItems =
    Boolean(cart?.hasUnavailableItems) ||
    unavailableItems.length > 0 ||
    items.some((item) => item.isAvailable === false);

  const isUpdating =
    cartQuery.isFetching || pendingMutations > 0;

  const canCheckout =
    cart?.canCheckout === true &&
    items.length > 0 &&
    !hasUnavailableItems &&
    !needsRefresh &&
    !cartQuery.isError &&
    !isUpdating;

  return {
    ...cartQuery,

    cart,
    items,
    unavailableItems,
    summary,
    syncIssues,

    hasPriceChanges:
      Boolean(cart?.hasPriceChanges) ||
      items.some((item) => item.priceChanged),

    hasUnavailableItems,
    isUpdating,
    canCheckout,
  };
}