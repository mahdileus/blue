import {
  parseHesabfaTag,
} from "./item.mapper";

export function normalizeHesabfaStock(item) {
  const tag = parseHesabfaTag(item?.Tag);

  const rawQuantity =
    Number(item?.Quantity || 0);

  const quantity =
    Number.isFinite(rawQuantity)
      ? Math.max(0, rawQuantity)
      : 0;

  const warehouses = Array.isArray(item?.Warehouse)
    ? item.Warehouse.map((warehouse) => ({
        code:
          warehouse?.Code != null
            ? Number(warehouse.Code)
            : null,

        rawQuantity:
          Number(warehouse?.Quantity || 0),

        quantity:
          Math.max(
            0,
            Number(warehouse?.Quantity || 0)
          ),
      }))
    : [];

  return {
    code:
      item?.Code != null
        ? String(item.Code).trim()
        : "",

    productCode:
      item?.ProductCode != null
        ? String(item.ProductCode).trim()
        : "",

    barcode:
      item?.Barcode != null
        ? String(item.Barcode).trim()
        : "",

    sourceProductId:
      tag.sourceProductId,

    sourceAttributeId:
      tag.sourceAttributeId,

    rawQuantity,

    quantity,

    warehouses,

    lastPurchaseCost:
      item?.LastPurchaseCost != null
        ? Number(item.LastPurchaseCost)
        : null,

    lastPurchaseDate:
      item?.LastPurchaseDate || null,

    lastVendor:
      item?.LastVendor || null,
  };
}
export function createStockIndex(stockItems = []) {
  const byCode = new Map();

  for (const raw of stockItems) {
    const item = normalizeHesabfaStock(raw);

    if (item.code) {
      byCode.set(item.code, item);
    }
  }

  return byCode;
}