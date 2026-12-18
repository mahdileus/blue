"use client";
import { useQuery } from "@tanstack/react-query";
import { paymentFetch } from "@/lib/payments/client";
export function usePaymentGateways() {
  return useQuery({
    queryKey: ["payment-gateways"],
    queryFn: () => paymentFetch("/api/payments/gateways"),
    staleTime: 30000,
    retry: 1,
  });
}
