'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  initiatePayment as initiatePaymentApi,
  verifyPayment as verifyPaymentApi,
  retryPayment as retryPaymentApi,
} from '@/lib/api/payments';

import { orderKeys } from '@/lib/queryKeys/orders';
import { paymentKeys } from '@/lib/queryKeys/payment';

function normalizePaymentResponse(response) {
  return response?.data || response || null;
}

function getPaymentRedirectUrl(payment) {
  return (
    payment?.redirectUrl ||
    payment?.paymentUrl ||
    payment?.gatewayUrl ||
    null
  );
}

async function invalidatePaymentRelatedQueries(queryClient, orderId) {
  if (!orderId) return;

  await Promise.all([
    queryClient.invalidateQueries({
      queryKey: orderKeys.detail(orderId),
    }),
    queryClient.invalidateQueries({
      queryKey: orderKeys.lists(),
    }),
    queryClient.invalidateQueries({
      queryKey: paymentKeys.status(orderId),
    }),
  ]);
}

export function usePayment() {
  const queryClient = useQueryClient();

  const initiateMutation = useMutation({
    mutationFn: initiatePaymentApi,
  });

  const verifyMutation = useMutation({
    mutationFn: verifyPaymentApi,
    onSuccess: async (data) => {
      const payment = normalizePaymentResponse(data);
      const orderId = payment?.orderId;

      await invalidatePaymentRelatedQueries(queryClient, orderId);
    },
  });

  const retryMutation = useMutation({
    mutationFn: retryPaymentApi,
    onSuccess: async (data) => {
      const payment = normalizePaymentResponse(data);
      const orderId = payment?.orderId;

      await invalidatePaymentRelatedQueries(queryClient, orderId);
    },
  });

  const startPayment = async (orderId) => {
    if (!orderId) {
      throw new Error('orderId is required for payment');
    }

    const response = await initiateMutation.mutateAsync(orderId);
    const payment = normalizePaymentResponse(response);

    const redirectUrl = getPaymentRedirectUrl(payment);

    if (!redirectUrl) {
      throw new Error('Payment gateway URL not returned');
    }

    if (typeof window !== 'undefined') {
      window.location.href = redirectUrl;
    }

    return payment;
  };

  const verifyPaymentResult = async (params) => {
    const response = await verifyMutation.mutateAsync(params);
    return normalizePaymentResponse(response);
  };

  const retryOrderPayment = async (orderId) => {
    if (!orderId) {
      throw new Error('orderId is required for retry payment');
    }

    const response = await retryMutation.mutateAsync(orderId);
    const payment = normalizePaymentResponse(response);

    const redirectUrl = getPaymentRedirectUrl(payment);

    if (!redirectUrl) {
      throw new Error('Payment gateway URL not returned');
    }

    if (typeof window !== 'undefined') {
      window.location.href = redirectUrl;
    }

    return payment;
  };

  return {
    startPayment,
    verifyPayment: verifyPaymentResult,
    retryPayment: retryOrderPayment,

    isInitiating: initiateMutation.isPending,
    isVerifying: verifyMutation.isPending,
    isRetrying: retryMutation.isPending,
    isProcessingPayment:
      initiateMutation.isPending ||
      verifyMutation.isPending ||
      retryMutation.isPending,

    initiateError: initiateMutation.error,
    verifyError: verifyMutation.error,
    retryError: retryMutation.error,
  };
}
