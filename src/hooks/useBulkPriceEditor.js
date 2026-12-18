"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  fetchBulkPriceOptions,
  fetchBulkPriceProducts,
  saveBulkPriceChanges,
} from "@/utils/bulk-price/api";

import {
  DEFAULT_FILTERS,
  DEFAULT_PAGINATION,
} from "@/utils/bulk-price/constants";

import { getOriginalProductMap } from "@/utils/bulk-price/changeTracker";
import { buildBulkPriceSavePayload } from "@/utils/bulk-price/payload";
import { normalizeEditableValue } from "@/utils/bulk-price/formatters";

export default function useBulkPriceEditor() {
  const [items, setItems] = useState([]);
  const [originalMap, setOriginalMap] = useState({});
  const [options, setOptions] = useState({
    categories: [],
    manufacturers: [],
    productTypes: [],
    stockStatuses: [],
    productStatuses: [],
    publishStatuses: [],
    sortFields: [],
    sortOrders: [],
  });

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [pagination, setPagination] = useState(DEFAULT_PAGINATION);

  const [loading, setLoading] = useState(true);
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [saveErrors, setSaveErrors] = useState([]);

  const firstLoadRef = useRef(true);

  const queryParams = useMemo(() => {
    return {
      ...filters,
      page: pagination.page,
      limit: pagination.limit,
    };
  }, [filters, pagination.page, pagination.limit]);

  const changedPayload = useMemo(() => {
    return buildBulkPriceSavePayload(items, originalMap);
  }, [items, originalMap]);

  const hasChanges = changedPayload.length > 0;

  const loadOptions = useCallback(async () => {
    try {
      setOptionsLoading(true);

      const data = await fetchBulkPriceOptions();

      setOptions(data);
    } catch (err) {
      console.error("Bulk price options error:", err);
    } finally {
      setOptionsLoading(false);
    }
  }, []);

  const loadProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await fetchBulkPriceProducts(queryParams);

      setItems(data.items || []);
      setOriginalMap(getOriginalProductMap(data.items || []));
      setPagination((prev) => ({
        ...prev,
        ...(data.pagination || DEFAULT_PAGINATION),
      }));
    } catch (err) {
      setError(err.message || "خطا در دریافت محصولات");
    } finally {
      setLoading(false);
    }
  }, [queryParams]);

  useEffect(() => {
    loadOptions();
  }, [loadOptions]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const updateFilter = useCallback((key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
    }));

    setPagination((prev) => ({
      ...prev,
      page: 1,
    }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    setPagination((prev) => ({
      ...prev,
      page: 1,
    }));
  }, []);

  const setPage = useCallback((page) => {
    setPagination((prev) => ({
      ...prev,
      page,
    }));
  }, []);

  const setLimit = useCallback((limit) => {
    setPagination((prev) => ({
      ...prev,
      limit,
      page: 1,
    }));
  }, []);

  const updateProductField = useCallback((productId, field, value) => {
    setItems((prev) =>
      prev.map((product) => {
        const id = String(product?._id || product?.id || "");

        if (id !== String(productId)) return product;

        return {
          ...product,
          [field]: normalizeEditableValue(field, value),
        };
      })
    );
  }, []);

  const updateVariantField = useCallback(
    (productId, variantId, field, value) => {
      setItems((prev) =>
        prev.map((product) => {
          const id = String(product?._id || product?.id || "");

          if (id !== String(productId)) return product;

          return {
            ...product,
            variants: Array.isArray(product.variants)
              ? product.variants.map((variant) => {
                  const currentVariantId = String(
                    variant?._id || variant?.id || ""
                  );

                  if (currentVariantId !== String(variantId)) return variant;

                  return {
                    ...variant,
                    [field]: normalizeEditableValue(field, value),
                  };
                })
              : [],
          };
        })
      );
    },
    []
  );

  const saveChanges = useCallback(async () => {
    if (!hasChanges || saving) return;

    try {
      setSaving(true);
      setSaveMessage("");
      setSaveErrors([]);

      const payload = buildBulkPriceSavePayload(items, originalMap);

      const result = await saveBulkPriceChanges(payload);

      setSaveMessage(
        `${result.updatedCount} محصول بروزرسانی شد${
          result.errorCount ? `، ${result.errorCount} خطا` : ""
        }`
      );

      setSaveErrors(result.errors || []);

      await loadProducts();
    } catch (err) {
      setSaveMessage(err.message || "خطا در ذخیره تغییرات");
      setSaveErrors(err?.data?.errors || err?.data?.data?.errors || []);
    } finally {
      setSaving(false);
    }
  }, [hasChanges, saving, items, originalMap, loadProducts]);

  const discardChanges = useCallback(() => {
    loadProducts();
  }, [loadProducts]);

  return {
    items,
    options,
    filters,
    pagination,

    loading,
    optionsLoading,
    saving,
    error,

    hasChanges,
    changedCount: changedPayload.length,
    changedPayload,

    saveMessage,
    saveErrors,

    loadProducts,
    updateFilter,
    resetFilters,
    setPage,
    setLimit,

    updateProductField,
    updateVariantField,

    saveChanges,
    discardChanges,
  };
}
