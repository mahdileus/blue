"use client";

import { useCheckout } from "@/hooks/useCheckout";

import CartEmpty from "../components/template/cart/CartEmpty";
import CartLoading from "../components/template/cart/CartLoading";
import CheckoutLayout from "../components/template/checkout/CheckoutLayout";

export default function CheckoutPageClient() {
  const checkout = useCheckout();

  const items = Array.isArray(checkout.items)
    ? checkout.items
    : Array.isArray(checkout.cart)
      ? checkout.cart
      : [];

  if (checkout.isLoading && items.length === 0) {
    return <CartLoading />;
  }

  if (items.length === 0) {
    return <CartEmpty />;
  }

  return <CheckoutLayout checkout={checkout} />;
}