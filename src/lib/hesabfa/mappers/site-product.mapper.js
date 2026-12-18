import {
  hesabfaToSitePrice,
} from "./money.mapper";

function getStock(stockIndex, code) {
  return stockIndex.get(code)?.quantity ?? 0;
}

export function mapSimpleProduct({
  item,
  stockIndex,
}) {
  return {
    title: item.name,

    price: hesabfaToSitePrice(
      item.sellPrice
    ),

    stock: getStock(
      stockIndex,
      item.code
    ),

    hesabfa: {
      itemId: item.itemId,
      code: item.code,
      productCode: item.productCode,
      barcode: item.barcode,

      nodeId: item.nodeId,
      nodeName: item.nodeName,

      sourceProductId:
        item.sourceProductId,

      sourceAttributeId:
        item.sourceAttributeId,

      lastSyncAt: new Date(),
      syncError: "",
    },
  };
}
export function mapVariant({
  item,
  stockIndex,
}) {
  return {
    name: item.name,

    sku:
      item.productCode ||
      item.code,

    price: hesabfaToSitePrice(
      item.sellPrice
    ),

    stock: getStock(
      stockIndex,
      item.code
    ),

    hesabfa: {
      itemId: item.itemId,
      code: item.code,
      productCode: item.productCode,
      barcode: item.barcode,

      nodeId: item.nodeId,
      nodeName: item.nodeName,

      sourceProductId:
        item.sourceProductId,

      sourceAttributeId:
        item.sourceAttributeId,

      lastSyncAt: new Date(),
      syncError: "",
    },
  };
}
export function mapVariableProduct({
  group,
  stockIndex,
}) {
  const parent = group.parent;

  const variants = group.variants.map(
    (variant) =>
      mapVariant({
        item: variant,
        stockIndex,
      })
  );

  return {
    title: parent?.name || "",

    price: parent
      ? hesabfaToSitePrice(parent.sellPrice)
      : 0,

    stock: 0,

    variants,

    hesabfa: parent
      ? {
          itemId: parent.itemId,
          code: parent.code,
          productCode:
            parent.productCode,
          barcode:
            parent.barcode,

          nodeId:
            parent.nodeId,

          nodeName:
            parent.nodeName,

          sourceProductId:
            parent.sourceProductId,

          sourceAttributeId:
            parent.sourceAttributeId,

          lastSyncAt:
            new Date(),

          syncError: "",
        }
      : {},

    isVariable: true,
  };
}