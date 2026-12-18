'use client';

import { useMemo, useState } from 'react';
import { useMutation } from '@tanstack/react-query';

import { validateCoupon } from '@/lib/api/coupons';

function normalizeCouponValidationResponse(response) {
  const data = response?.data || response || null;

  if (!data) return null;

  return {
    code: data.code || '',
    discountAmount: Number(data.discountAmount || 0),
    finalTotal:
      data.finalTotal !== undefined && data.finalTotal !== null
        ? Number(data.finalTotal)
        : null,
    raw: data,
  };
}

export function useCouponValidation() {
  const [appliedCoupon, setAppliedCoupon] = useState(null);

  const validateMutation = useMutation({
    mutationFn: validateCoupon,
    onSuccess: (response) => {
      setAppliedCoupon(normalizeCouponValidationResponse(response));
    },
    onError: () => {
      setAppliedCoupon(null);
    },
  });

  const applyCoupon = async ({ code, cartTotal, items, shippingMethodId }) => {
    const normalizedCode = String(code || '').trim();

    if (!normalizedCode) {
      setAppliedCoupon(null);
      throw new Error('کد تخفیف را وارد کنید');
    }

    return validateMutation.mutateAsync({
      code: normalizedCode,
      cartTotal,
      items,
      shippingMethodId,
    });
  };

  const clearCoupon = () => {
    setAppliedCoupon(null);
    validateMutation.reset();
  };

  const discountAmount = useMemo(
    () => appliedCoupon?.discountAmount || 0,
    [appliedCoupon]
  );

  const finalTotal = useMemo(
    () => appliedCoupon?.finalTotal ?? null,
    [appliedCoupon]
  );

  return {
    appliedCoupon,
    discountAmount,
    finalTotal,
    applyCoupon,
    clearCoupon,
    isValidating: validateMutation.isPending,
    error: validateMutation.error,
    reset: validateMutation.reset,
  };
}
