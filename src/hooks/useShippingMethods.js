'use client';

import { useQuery } from '@tanstack/react-query';
import { shippingKeys } from '@/lib/queryKeys/shipping';
import { getShippingMethods as getShippingMethodsApi } from '@/lib/api/shipping';

function normalizeShippingMethods(response) {
  if (Array.isArray(response)) return response;

  if (Array.isArray(response?.methods)) {
    return response.methods;
  }

  if (Array.isArray(response?.shippingMethods)) {
    return response.shippingMethods;
  }

  if (Array.isArray(response?.data)) {
    return response.data;
  }

  if (Array.isArray(response?.data?.methods)) {
    return response.data.methods;
  }

  if (Array.isArray(response?.data?.shippingMethods)) {
    return response.data.shippingMethods;
  }

  return [];
}

export function useShippingMethods(addressId) {
  const shippingQuery = useQuery({
    queryKey: shippingKeys.list(addressId),
    queryFn: async () => {
      const response = await getShippingMethodsApi(addressId);
      return normalizeShippingMethods(response);
    },
    enabled: !!addressId,
    staleTime: 10 * 60 * 1000,
  });

  return {
    shippingMethods: Array.isArray(shippingQuery.data) ? shippingQuery.data : [],
    isLoading: shippingQuery.isLoading,
    isFetching: shippingQuery.isFetching,
    isError: shippingQuery.isError,
    error: shippingQuery.error,
    refetch: shippingQuery.refetch,
  };
}
