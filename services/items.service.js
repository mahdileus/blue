import { hesabfaRequest } from "@/lib/hesabfa/client";

const sleep = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

export async function getItemByCode(code) {
  if (!code) {
    throw new Error("Hesabfa item code is required");
  }

  const response = await hesabfaRequest(
    "item/get",
    {
      code: String(code),
    },
    {
      retry: true,
    }
  );

  return response.result;
}

export async function getItemByBarcode(barcode) {
  if (!barcode) {
    throw new Error("Barcode is required");
  }

  const response = await hesabfaRequest(
    "item/getByBarcode",
    {
      barcode: String(barcode),
    },
    {
      retry: true,
    }
  );

  return response.result;
}

export async function getItemsByIds(idList) {
  if (!Array.isArray(idList) || idList.length === 0) {
    return [];
  }

  const ids = [
    ...new Set(
      idList
        .map(Number)
        .filter(Number.isFinite)
    ),
  ];

  if (ids.length === 0) {
    return [];
  }

  const response = await hesabfaRequest(
    "item/getById",
    {
      idList: ids,
    },
    {
      retry: true,
    }
  );

  return response.result;
}

export async function getItems({
  take = 100,
  skip = 0,
  sortBy = "Code",
  sortDesc = false,
  search,
  searchFields,
  filters,
} = {}) {
  const queryInfo = {
    take,
    skip,
    sortBy,
    sortDesc,
  };

  if (search) {
    queryInfo.search = search;
  }

  if (
    Array.isArray(searchFields) &&
    searchFields.length
  ) {
    queryInfo.searchFields = searchFields;
  }

  if (Array.isArray(filters) && filters.length) {
    queryInfo.filters = filters;
  }

  const response = await hesabfaRequest(
    "item/getItems",
    {
      queryInfo,
    },
    {
      retry: true,
    }
  );

  return response.result;
}

export async function getAllItems({
  batchSize = 100,
  filters,
  delayMs = 350,
  maxPageRetries = 3,
} = {}) {
  const items = [];

  let skip = 0;

  while (true) {
    let result = null;

    for (
      let attempt = 1;
      attempt <= maxPageRetries;
      attempt++
    ) {
      try {
        result = await getItems({
          take: batchSize,
          skip,
          sortBy: "Code",
          sortDesc: false,
          filters,
        });

        break;
      } catch (error) {
        const canRetry =
          error?.code === 101 &&
          attempt < maxPageRetries;

        if (!canRetry) {
          throw error;
        }

        await sleep(1500 * attempt);
      }
    }

    const list = Array.isArray(result?.List)
      ? result.List
      : Array.isArray(result)
        ? result
        : [];

    items.push(...list);

    console.log(
      `[HESABFA_ITEMS] fetched=${items.length} skip=${skip} batch=${list.length}`
    );

    if (list.length < batchSize) {
      break;
    }

    skip += batchSize;

    await sleep(delayMs);
  }

  return items;
}

export async function getItemQuantities(
  codes = []
) {
  const payload = {};

  if (Array.isArray(codes) && codes.length) {
    payload.codes = [
      ...new Set(
        codes
          .map(String)
          .map((code) => code.trim())
          .filter(Boolean)
      ),
    ];
  }

  const response = await hesabfaRequest(
    "item/GetQuantity2",
    payload,
    {
      retry: true,
    }
  );

  return response.result;
}