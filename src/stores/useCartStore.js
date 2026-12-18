"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

import {
  calcFinalPrice,
  normalizePriceType,
  toNumber,
} from "@/utils/productPricing";

// ---------- Helpers ----------

function generateSessionId() {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return `session_${globalThis.crypto.randomUUID()}`;
  }

  return `session_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 14)}`;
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

    if (value.id && typeof value.id === "string") {
      return normalizeId(value.id);
    }

    if (typeof value.toHexString === "function") {
      return value.toHexString();
    }
  }

  return null;
}

function normalizeQuantity(value, fallback = 1) {
  const quantity = Number(value);

  return Number.isSafeInteger(quantity) && quantity > 0
    ? quantity
    : fallback;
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

function isSameCartItem(item, productId, variantId) {
  const normalizedProductId = normalizeId(productId);

  if (!normalizedProductId) return false;

  return (
    getProductId(item) === normalizedProductId &&
    getVariantId(item) === normalizeId(variantId)
  );
}

function buildProductSnapshot(product) {
  if (!product || typeof product !== "object") return null;

  return {
    title: product.title || "",
    slug: product.slug || "",
    thumbnail:
      typeof product.thumbnail === "string"
        ? product.thumbnail
        : product.thumbnail?.url || "",
    sku: product.sku || "",
  };
}

function normalizeCartItem(item = {}) {
  const productId = getProductId(item);
  const variantId = getVariantId(item);

  const price = Math.max(
    toNumber(item.basePrice ?? item.price),
    0
  );

  const discountPercent = Math.min(
    Math.max(toNumber(item.discountPercent), 0),
    99
  );

  const fallbackFinalPrice = calcFinalPrice(
    price,
    discountPercent
  );

  const finalUnitPrice = Math.max(
    toNumber(
      item.finalUnitPrice ?? item.finalPrice,
      fallbackFinalPrice
    ),
    0
  );

  // تعداد نامعتبر سرور به تعداد معتبر ساختگی تبدیل نمی‌شود.
  const quantity = normalizeQuantity(item.quantity, 0);

  const hasStock =
    item.availableStock !== undefined &&
    item.availableStock !== null;

  const availableStock = hasStock
    ? Math.max(toNumber(item.availableStock), 0)
    : null;

  const isAvailable =
    quantity > 0 &&
    item.isAvailable !== false &&
    (availableStock === null || availableStock >= quantity);

  return {
    ...item,
    productId,

    // سازگاری با ساختار قبلی Store
    product: productId,

    variantId,
    variant: item.variant || null,
    productSnapshot:
      item.productSnapshot ||
      buildProductSnapshot(item.product),

    quantity,
    price,
    basePrice: price,
    discountPercent,
    finalPrice: finalUnitPrice,
    finalUnitPrice,
    totalPrice: finalUnitPrice * quantity,

    priceType: normalizePriceType(item.priceType),
    hasDiscount: finalUnitPrice < price,

    availableStock,
    isAvailable,
    includedInTotals:
      isAvailable && item.includedInTotals !== false,

    priceChanged: Boolean(item.priceChanged),
  };
}

function normalizeItems(items) {
  if (!Array.isArray(items)) return [];

  return items
    .filter((item) => item && typeof item === "object")
    .map(normalizeCartItem)
    .filter((item) => item.productId);
}

function calculateLocalSummary(items) {
  let subtotal = 0;
  let itemsDiscount = 0;
  let totalPrice = 0;

  for (const item of items) {
    if (
      item.includedInTotals === false ||
      item.isAvailable === false
    ) {
      continue;
    }

    const quantity = normalizeQuantity(item.quantity, 0);
    const price = Math.max(
      toNumber(item.basePrice ?? item.price),
      0
    );

    const finalUnitPrice = Math.max(
      toNumber(
        item.finalUnitPrice ?? item.finalPrice,
        calcFinalPrice(price, item.discountPercent)
      ),
      0
    );

    subtotal += price * quantity;
    itemsDiscount += Math.max(price - finalUnitPrice, 0) * quantity;
    totalPrice += finalUnitPrice * quantity;
  }

  return {
    subtotal,
    itemsDiscount,
    couponDiscount: 0,
    shippingCost: 0,
    tax: 0,
    totalPrice,
    totalPayable: totalPrice,
  };
}

function normalizeServerPricing(pricing, fallback) {
  if (!pricing || typeof pricing !== "object") return null;

  const result = {};

  for (const key of Object.keys(fallback)) {
    result[key] = Math.max(
      toNumber(pricing[key] ?? fallback[key], fallback[key]),
      0
    );
  }

  return result;
}

function emptyCartState() {
  return {
    items: [],
    unavailableItems: [],
    syncIssues: [],
    serverPricing: null,
    hasPriceChanges: false,
    hasUnavailableItems: false,
    canCheckout: false,
    needsRefresh: true,
  };
}

/**
 * تغییر محلی فقط برای نمایش است.
 * بعد از آن باید پاسخ سرور دوباره دریافت شود.
 */
function localItemsState(items, unavailableItems = []) {
  return {
    items,
    serverPricing: null,
    canCheckout: false,
    needsRefresh: true,
    hasPriceChanges: items.some((item) => item.priceChanged),
    hasUnavailableItems:
      unavailableItems.length > 0 ||
      items.some((item) => !item.isAvailable),
  };
}

// ---------- Store ----------

export const useCartStore = create(
  persist(
    (set, get) => ({
      ...emptyCartState(),

      isCartOpen: false,
      sessionId: null,
      hydrated: false,

      setHydrated: () => set({ hydrated: true }),

      initSession: () => {
        if (!get().sessionId) {
          set({ sessionId: generateSessionId() });
        }
      },

      setServerCart: (response) => {
        const cart = response?.data ?? response;

        // پاسخ ناقص یا خطا نباید سبد فعلی را پاک کند.
        if (!cart || !Array.isArray(cart.items)) return;

        const items = normalizeItems(cart.items);

        const unavailableItems = Array.isArray(cart.unavailableItems)
          ? cart.unavailableItems
          : [];

        const fallback = calculateLocalSummary(items);

        const hasUnavailableItems =
          Boolean(cart.hasUnavailableItems) ||
          unavailableItems.length > 0 ||
          items.some((item) => !item.isAvailable);

        set({
          items,
          unavailableItems,

          // پیام‌های sync تا پاک‌کردن صریح یا sync بعدی حفظ می‌شوند.
          syncIssues: Array.isArray(cart.syncIssues)
            ? cart.syncIssues
            : get().syncIssues,

          serverPricing: normalizeServerPricing(
            cart.pricing,
            fallback
          ),

          hasPriceChanges:
            Boolean(cart.hasPriceChanges) ||
            items.some((item) => item.priceChanged),

          hasUnavailableItems,

          canCheckout:
            cart.canCheckout === true &&
            items.length > 0 &&
            !hasUnavailableItems,

          needsRefresh: false,
        });
      },

      clearSyncIssues: () => set({ syncIssues: [] }),

      markStale: () =>
        set({
          needsRefresh: true,
          canCheckout: false,
        }),

      toggleCart: () =>
        set((state) => ({
          isCartOpen: !state.isCartOpen,
        })),

      openCart: () => set({ isCartOpen: true }),

      closeCart: () => set({ isCartOpen: false }),

      addItem: (item) =>
        set((state) => {
          const productId = getProductId(item);
          const variantId = getVariantId(item);
          const quantity = normalizeQuantity(item?.quantity ?? 1, 0);

          if (!productId || !quantity) return state;

          const index = state.items.findIndex((entry) =>
            isSameCartItem(entry, productId, variantId)
          );

          const items = [...state.items];

          if (index >= 0) {
            const previous = items[index];
            const nextQuantity = previous.quantity + quantity;

            if (!Number.isSafeInteger(nextQuantity)) return state;

            // Payload بدون قیمت، قیمت قبلی را صفر نمی‌کند.
            items[index] = normalizeCartItem({
              ...previous,
              ...item,
              productId,
              variantId,
              quantity: nextQuantity,
            });
          } else {
            items.push(
              normalizeCartItem({
                ...item,
                productId,
                variantId,
                quantity,
              })
            );
          }

          return localItemsState(items, state.unavailableItems);
        }),

      updateQuantity: (productId, variantId, quantity) =>
        set((state) => {
          const nextQuantity = Number(quantity);

          if (
            !Number.isSafeInteger(nextQuantity) ||
            nextQuantity < 0
          ) {
            return state;
          }

          const items = state.items.flatMap((item) => {
            if (!isSameCartItem(item, productId, variantId)) {
              return [item];
            }

            if (nextQuantity === 0) return [];

            const availableStock = item.availableStock;
            const isAvailable =
              availableStock == null ||
              availableStock >= nextQuantity;

            return [
              normalizeCartItem({
                ...item,
                quantity: nextQuantity,
                isAvailable,
                includedInTotals: isAvailable,
                availabilityMessage: isAvailable
                  ? ""
                  : item.availabilityMessage,
              }),
            ];
          });

          return localItemsState(items, state.unavailableItems);
        }),

      increaseItem: (productId, variantId) => {
        const item = get().items.find((entry) =>
          isSameCartItem(entry, productId, variantId)
        );

        if (!item) return;

        get().updateQuantity(
          productId,
          variantId,
          item.quantity + 1
        );
      },

      decreaseItem: (productId, variantId) => {
        const item = get().items.find((entry) =>
          isSameCartItem(entry, productId, variantId)
        );

        if (!item) return;

        get().updateQuantity(
          productId,
          variantId,
          Math.max(item.quantity - 1, 0)
        );
      },

      removeItem: (productId, variantId) =>
        set((state) => {
          const items = state.items.filter(
            (item) =>
              !isSameCartItem(item, productId, variantId)
          );

          const unavailableItems = state.unavailableItems.filter(
            (item) =>
              !isSameCartItem(item, productId, variantId)
          );

          return {
            ...localItemsState(items, unavailableItems),
            unavailableItems,
          };
        }),

      // برای آیتم حذف‌شده‌ای که دیگر productId ندارد.
      removeUnavailableItem: (itemId) =>
        set((state) => {
          const unavailableItems = state.unavailableItems.filter(
            (item) => String(item._id) !== String(itemId)
          );

          return {
            ...localItemsState(state.items, unavailableItems),
            unavailableItems,
          };
        }),

      clearCart: () => set(emptyCartState()),

      resetCart: () =>
        set({
          ...emptyCartState(),
          isCartOpen: false,
          sessionId: generateSessionId(),
        }),

      getTotalItems: () => {
        const state = get();

        return [...state.items, ...state.unavailableItems].reduce(
          (sum, item) =>
            sum + normalizeQuantity(item.quantity, 0),
          0
        );
      },

      getPricingSummary: () => {
        const state = get();

        if (!state.needsRefresh && state.serverPricing) {
          return { ...state.serverPricing };
        }

        return calculateLocalSummary(state.items);
      },

      getSubtotal: () =>
        get().getPricingSummary().subtotal,

      getTotalDiscount: () =>
        get().getPricingSummary().itemsDiscount,

      getTotalPrice: () =>
        get().getPricingSummary().totalPrice,

      getPartnerItemsCount: () =>
        get().items.reduce((sum, item) => {
          if (
            item.priceType !== "partner" ||
            item.isAvailable === false ||
            item.includedInTotals === false
          ) {
            return sum;
          }

          return sum + normalizeQuantity(item.quantity, 0);
        }, 0),

      hasPartnerPricing: () =>
        get().getPartnerItemsCount() > 0,
    }),

    {
      name: "cart-storage",

      partialize: (state) => ({
        items: state.items,
        unavailableItems: state.unavailableItems,
        sessionId: state.sessionId,
      }),

      merge: (persistedState, currentState) => {
        const persisted = persistedState || {};

        return {
          ...currentState,
          items: normalizeItems(persisted.items),

          unavailableItems: Array.isArray(persisted.unavailableItems)
            ? persisted.unavailableItems
            : [],

          sessionId:
            typeof persisted.sessionId === "string" &&
            persisted.sessionId.trim()
              ? persisted.sessionId
              : null,

          // دادهٔ ذخیره‌شده فقط برای نمایش اولیه است.
          hydrated: false,
          needsRefresh: true,
          canCheckout: false,
          serverPricing: null,
        };
      },

      onRehydrateStorage: () => (_state, error) => {
        // اجرای بعد از ساخت Store، حتی در صورت خطای storage.
        queueMicrotask(() => {
          if (error) {
            console.error("Cart hydration failed:", error);
          }

          const store = useCartStore.getState();

          store.initSession();
          store.setHydrated();
        });
      },
    }
  )
);