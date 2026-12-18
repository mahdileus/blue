"use client";

import { useQuery } from "@tanstack/react-query";

export function useAuth() {
  const query = useQuery({
    queryKey: ["auth", "me"],
    queryFn: async () => {
      const res = await fetch("/api/auth/me", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        return {
          user: null,
          isAuthenticated: false,
          message: data?.message || "کاربر وارد نشده است",
        };
      }

      return {
        user: data?.data || null,
        isAuthenticated: Boolean(data?.isAuthenticated || data?.success),
        message: data?.message || "",
      };
    },
    staleTime: 0,
    retry: false,
  });

  return {
    user: query.data?.user || null,
    isAuthenticated: Boolean(query.data?.isAuthenticated),
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,
    refetch: query.refetch,
  };
}
