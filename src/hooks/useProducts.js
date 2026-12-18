import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { apiRequest, buildUrl } from "@/lib/api";

function normalizeProductsResponse(response) {
  return {
    ...response,
    products: response?.products || [],
    pagination: response?.pagination || null,
  };
}

function normalizeProductResponse(response) {
  const product = response?.product || response || null;

  return {
    ...response,
    product,
    comments: response?.comments || [],
    relatedProducts: response?.relatedProducts || [],
  };
}

export function useProducts(filters = {}) {
  return useQuery({
    queryKey: ["products", "list", filters],
    queryFn: async () => {
      const url = buildUrl("/api/products", filters);
      const response = await apiRequest(url);

      return normalizeProductsResponse(response);
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useInfiniteProducts(filters = {}) {
  return useInfiniteQuery({
    queryKey: ["products", "infinite", filters],
    queryFn: async ({ pageParam = 1 }) => {
      const url = buildUrl("/api/products", {
        ...filters,
        page: pageParam,
      });

      const response = await apiRequest(url);

      return normalizeProductsResponse(response);
    },
    getNextPageParam: (lastPage) => {
      const pagination = lastPage?.pagination;

      if (!pagination) return undefined;

      const { page, pages } = pagination;

      return page < pages ? page + 1 : undefined;
    },
    initialPageParam: 1,
    staleTime: 5 * 60 * 1000,
  });
}

export function useProduct(slug) {
  return useQuery({
    queryKey: ["product", slug],
    queryFn: async () => {
      const response = await apiRequest(
        `/api/products/${encodeURIComponent(slug)}`
      );

      return normalizeProductResponse(response);
    },
    enabled: !!slug,
    staleTime: 10 * 60 * 1000,
  });
}

export function useProductSearch(searchTerm) {
  const term = searchTerm?.trim() || "";

  return useQuery({
    queryKey: ["products", "search", term],
    queryFn: async () => {
      const url = buildUrl("/api/products", {
        search: term,
        limit: 10,
      });

      const response = await apiRequest(url);

      return normalizeProductsResponse(response);
    },
    enabled: term.length >= 2,
    staleTime: 2 * 60 * 1000,
  });
}

export function useRelatedProducts(productId) {
  return useQuery({
    queryKey: ["products", "related", productId],
    queryFn: async () => {
      const response = await apiRequest(
        `/api/products/${encodeURIComponent(productId)}/related`
      );

      return normalizeProductsResponse(response);
    },
    enabled: !!productId,
    staleTime: 10 * 60 * 1000,
  });
}
