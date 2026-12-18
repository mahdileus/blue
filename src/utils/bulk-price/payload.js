import {
  getChangedFields,
  getEntityKey,
  hasChangesObject,
} from "./changeTracker";

export function buildBulkPriceSavePayload(items = [], originalMap = {}) {
  const payload = [];

  items.forEach((product) => {
    const productId = String(product?._id || product?.id || "");

    if (!productId) return;

    const productOriginal = originalMap[getEntityKey(productId)];
    const productChanges = getChangedFields(productOriginal, product);

    const variantChanges = [];

    if (Array.isArray(product?.variants)) {
      product.variants.forEach((variant) => {
        const variantId = String(variant?._id || variant?.id || "");

        if (!variantId) return;

        const variantOriginal = originalMap[getEntityKey(productId, variantId)];
        const changes = getChangedFields(variantOriginal, variant);

        if (hasChangesObject(changes)) {
          variantChanges.push({
            _id: variantId,
            ...changes,
          });
        }
      });
    }

    if (hasChangesObject(productChanges) || variantChanges.length > 0) {
      payload.push({
        _id: productId,
        ...productChanges,
        ...(variantChanges.length > 0
          ? {
              variants: variantChanges,
            }
          : {}),
      });
    }
  });

  return payload;
}
