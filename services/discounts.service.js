import { hesabfaRequest } from "@/lib/hesabfa/client";
import "server-only";


export async function getDiscountItems({
  take = 100,
  skip = 0,
  sortBy = "Id",
  sortDesc = false,
  filters,
} = {}) {
  const queryInfo = {
    take,
    skip,
    sortBy,
    sortDesc,
  };

  if (Array.isArray(filters) && filters.length) {
    queryInfo.filters = filters;
  }

  const response = await hesabfaRequest(
    "disCountItem/getItems",
    {
      queryInfo,
    },
    {
      retry: true,
    }
  );

  return response.result;
}
export async function getAllDiscountItems({
  batchSize = 100,
} = {}) {
  const discounts = [];

  let skip = 0;

  while (true) {
    const result = await getDiscountItems({
      take: batchSize,
      skip,
    });

    const list = Array.isArray(result?.List)
      ? result.List
      : Array.isArray(result)
        ? result
        : [];

    discounts.push(...list);

    if (list.length < batchSize) {
      break;
    }

    skip += batchSize;
  }

  return discounts;
}