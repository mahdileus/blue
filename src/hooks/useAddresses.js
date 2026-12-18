import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { addressKeys } from '@/lib/queryKeys/addresses';
import {
  getAddresses,
  createAddress as createAddressApi,
  updateAddress as updateAddressApi,
  deleteAddress as deleteAddressApi,
  setDefaultAddress as setDefaultAddressApi,
} from '@/lib/api/addresses';

function normalizeAddressesResponse(response) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.addresses)) return response.addresses;
  if (Array.isArray(response?.data?.addresses)) return response.data.addresses;
  if (Array.isArray(response?.data?.data?.addresses)) {
    return response.data.data.addresses;
  }
  return [];
}

function sortAddresses(addresses) {
  return [...addresses].sort((a, b) => {
    if (a?.isDefault && !b?.isDefault) return -1;
    if (!a?.isDefault && b?.isDefault) return 1;

    const aDate = a?.createdAt ? new Date(a.createdAt).getTime() : 0;
    const bDate = b?.createdAt ? new Date(b.createdAt).getTime() : 0;

    return bDate - aDate;
  });
}

export function useAddresses() {
  const queryClient = useQueryClient();

  const [updatingId, setUpdatingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [settingDefaultId, setSettingDefaultId] = useState(null);

  const addressesQuery = useQuery({
    queryKey: addressKeys.list(),
    queryFn: async () => {
      const response = await getAddresses();
      return normalizeAddressesResponse(response);
    },
  });

  const createMutation = useMutation({
    mutationFn: createAddressApi,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: addressKeys.all });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => updateAddressApi(id, data),
    onMutate: ({ id }) => {
      setUpdatingId(id);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: addressKeys.all });
    },
    onSettled: () => {
      setUpdatingId(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteAddressApi(id),
    onMutate: (id) => {
      setDeletingId(id);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: addressKeys.all });
    },
    onSettled: () => {
      setDeletingId(null);
    },
  });

  const setDefaultMutation = useMutation({
    mutationFn: (id) => setDefaultAddressApi(id),
    onMutate: (id) => {
      setSettingDefaultId(id);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: addressKeys.all });
    },
    onSettled: () => {
      setSettingDefaultId(null);
    },
  });

  const addresses = useMemo(() => {
    const list = Array.isArray(addressesQuery.data) ? addressesQuery.data : [];
    return sortAddresses(list);
  }, [addressesQuery.data]);

  const defaultAddress = useMemo(() => {
    return addresses.find((item) => item?.isDefault) || null;
  }, [addresses]);

  const isMutating =
    createMutation.isPending ||
    updateMutation.isPending ||
    deleteMutation.isPending ||
    setDefaultMutation.isPending;

  return {
    addresses,
    defaultAddress,

    isLoading: addressesQuery.isLoading,
    isFetching: addressesQuery.isFetching,
    isError: addressesQuery.isError,
    error: addressesQuery.error,
    refetch: addressesQuery.refetch,

    createAddress: createMutation.mutateAsync,
    updateAddress: (id, data) => updateMutation.mutateAsync({ id, data }),
    deleteAddress: deleteMutation.mutateAsync,
    setDefaultAddress: setDefaultMutation.mutateAsync,

    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
    isSettingDefault: setDefaultMutation.isPending,
    isMutating,

    updatingId,
    deletingId,
    settingDefaultId,
  };
}
