"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

const CHECKOUT_STEPS = ["address", "shipping", "payment", "review"];
const PAYMENT_METHODS = ["online", "cod"];
const PAYMENT_GATEWAYS = ["zibal", "sep"];

const initialState = {
  currentStep: "address",

  selectedAddressId: null,
  selectedShippingMethodId: null,

  paymentMethod: "online",
  paymentGateway: "zibal",

  couponCode: "",
  note: "",

  hydrated: false,
};

const persistedInitialState = {
  currentStep: initialState.currentStep,
  selectedAddressId: initialState.selectedAddressId,
  selectedShippingMethodId: initialState.selectedShippingMethodId,
  paymentMethod: initialState.paymentMethod,
  paymentGateway: initialState.paymentGateway,
  couponCode: initialState.couponCode,
  note: initialState.note,
};

const normalizeId = (value) => {
  if (!value) return null;

  if (typeof value === "string") return value;

  if (typeof value === "object") {
    return value._id?.toString?.() || value.id?.toString?.() || null;
  }

  return value.toString?.() || null;
};

const normalizeText = (value) => {
  if (typeof value !== "string") return "";
  return value.trim();
};

const normalizeCouponCode = (value) => {
  return normalizeText(value).toUpperCase();
};

export const useCheckoutStore = create(
  persist(
    (set) => ({
      ...initialState,

      setHydrated: (value = true) => set({ hydrated: Boolean(value) }),

      setCurrentStep: (step) =>
        set((state) => ({
          currentStep: CHECKOUT_STEPS.includes(step)
            ? step
            : state.currentStep,
        })),

      setSelectedAddressId: (addressId) =>
        set({
          selectedAddressId: normalizeId(addressId),
        }),

      setSelectedShippingMethodId: (shippingMethodId) =>
        set({
          selectedShippingMethodId: normalizeId(shippingMethodId),
        }),

      setPaymentMethod: (method) =>
        set((state) => ({
          paymentMethod: PAYMENT_METHODS.includes(method)
            ? method
            : state.paymentMethod,
        })),

      setPaymentGateway: (gateway) =>
        set((state) => ({
          paymentGateway: PAYMENT_GATEWAYS.includes(gateway)
            ? gateway
            : state.paymentGateway,
        })),

      setCouponCode: (code) =>
        set({
          couponCode: normalizeCouponCode(code),
        }),

      clearCouponCode: () =>
        set({
          couponCode: "",
        }),

      setNote: (note) =>
        set({
          note: normalizeText(note),
        }),

      resetCheckout: () =>
        set({
          ...persistedInitialState,
        }),
    }),
    {
      name: "checkout-storage",
      version: 2,
      storage: createJSONStorage(() => localStorage),
      migrate: (persistedState) => ({
        ...persistedState,
        paymentGateway: PAYMENT_GATEWAYS.includes(persistedState?.paymentGateway)
          ? persistedState.paymentGateway
          : "zibal",
      }),

      partialize: (state) => ({
        currentStep: state.currentStep,
        selectedAddressId: state.selectedAddressId,
        selectedShippingMethodId: state.selectedShippingMethodId,
        paymentMethod: state.paymentMethod,
        paymentGateway: state.paymentGateway,
        couponCode: state.couponCode,
        note: state.note,
      }),

      onRehydrateStorage: () => (state, error) => {
        if (!error) {
          state?.setHydrated?.(true);
        }
      },
    }
  )
);
