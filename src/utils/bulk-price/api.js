import { BULK_PRICE_API } from "./constants";

function buildQuery(params = {}) {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    searchParams.set(key, String(value));
  });

  const query = searchParams.toString();

  return query ? `?${query}` : "";
}

async function parseResponse(res) {
  let data = null;

  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok || !data?.success) {
    throw new Error(data?.message || "خطا در ارتباط با سرور");
  }

  return data;
}

export async function fetchBulkPriceProducts(params = {}) {
  const res = await fetch(`${BULK_PRICE_API.LIST}${buildQuery(params)}`, {
    method: "GET",
    cache: "no-store",
  });

  const data = await parseResponse(res);

  return {
    items: data?.data?.items || data?.items || [],
    pagination: data?.data?.pagination || data?.pagination || null,
  };
}

export async function fetchBulkPriceOptions(params = {}) {
  const res = await fetch(`${BULK_PRICE_API.OPTIONS}${buildQuery(params)}`, {
    method: "GET",
    cache: "no-store",
  });

  const data = await parseResponse(res);

  return {
    categories: data?.data?.categories || data?.categories || [],
    manufacturers:
      data?.data?.manufacturers ||
      data?.data?.brands ||
      data?.manufacturers ||
      data?.brands ||
      [],

    productTypes:
      data?.data?.filters?.productTypes || data?.productTypes || [],

    stockStatuses:
      data?.data?.filters?.stockStatuses || data?.stockStatuses || [],

    productStatuses:
      data?.data?.filters?.productStatuses || data?.productStatuses || [],

    publishStatuses:
      data?.data?.filters?.publishStatuses || data?.publishStatuses || [],

    sortFields:
      data?.data?.filters?.sortFields || data?.sortFields || [],

    sortOrders:
      data?.data?.filters?.sortOrders || data?.sortOrders || [],
  };
}

export async function saveBulkPriceChanges(items = []) {
  const res = await fetch(BULK_PRICE_API.SAVE, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    cache: "no-store",
    body: JSON.stringify({
      items,
    }),
  });

  const data = await res.json().catch(() => null);

  if (!res.ok || !data?.success) {
    const error = new Error(data?.message || "خطا در ذخیره تغییرات");
    error.data = data;
    throw error;
  }

  return {
    updatedCount: data?.data?.updatedCount ?? data?.updatedCount ?? 0,
    skippedCount: data?.data?.skippedCount ?? data?.skippedCount ?? 0,
    errorCount: data?.data?.errorCount ?? data?.errorCount ?? 0,
    results: data?.data?.results || data?.results || [],
    errors: data?.data?.errors || data?.errors || [],
    raw: data,
  };
}
