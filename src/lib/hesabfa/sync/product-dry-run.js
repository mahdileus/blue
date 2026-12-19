import {
  getAllItems,
  getItemQuantities,
} from "@/lib/hesabfa/index.js";

import {
  groupHesabfaProducts,
} from "../mappers/product-group.mapper";

import {
  createStockIndex,
} from "../mappers/stock.mapper";

import {
  mapSimpleProduct,
  mapVariableProduct,
} from "../mappers/site-product.mapper";

export async function buildProductDryRun() {
  const [
    items,
    quantities,
  ] = await Promise.all([
    getAllItems({
      batchSize: 100,
    }),

    getItemQuantities([]),
  ]);

  const groups =
    groupHesabfaProducts(items);

  const stockList =
    Array.isArray(quantities)
      ? quantities
      : quantities?.List || [];

  const stockIndex =
    createStockIndex(stockList);

  const products = [];

  for (const group of groups) {
    if (
      group.type === "variable"
    ) {
      products.push({
        type: "variable",

        sourceProductId:
          group.sourceProductId,

        product:
          mapVariableProduct({
            group,
            stockIndex,
          }),
      });

      continue;
    }

    products.push({
      type: "simple",

      sourceProductId:
        group.sourceProductId,

      product:
        mapSimpleProduct({
          item: group.parent,
          stockIndex,
        }),
    });
  }

  return {
    rawItemCount:
      items.length,

    productCount:
      products.length,

    simpleCount:
      products.filter(
        (item) =>
          item.type === "simple"
      ).length,

    variableCount:
      products.filter(
        (item) =>
          item.type === "variable"
      ).length,

    products,
  };
}