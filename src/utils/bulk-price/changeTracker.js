import { EDITABLE_FIELDS } from "./constants";
import { normalizeEditableValue } from "./formatters";

export function getEntityKey(productId, variantId = null) {
  return variantId ? `${productId}::${variantId}` : productId;
}

export function getOriginalProductMap(items = []) {
  const map = {};

  items.forEach((product) => {
    const productId = String(product?._id || product?.id || "");

    if (!productId) return;

    map[getEntityKey(productId)] = getEditableSnapshot(product);

    if (Array.isArray(product?.variants)) {
      product.variants.forEach((variant) => {
        const variantId = String(variant?._id || variant?.id || "");

        if (!variantId) return;

        map[getEntityKey(productId, variantId)] = getEditableSnapshot(variant);
      });
    }
  });

  return map;
}

export function getEditableSnapshot(entity) {
  const snapshot = {};

  EDITABLE_FIELDS.forEach((field) => {
    snapshot[field] = normalizeEditableValue(field, entity?.[field]);
  });

  return snapshot;
}

export function isFieldChanged(originalValue, currentValue, field) {
  const original = normalizeEditableValue(field, originalValue);
  const current = normalizeEditableValue(field, currentValue);

  return Number(original || 0) !== Number(current || 0);
}

export function getChangedFields(originalSnapshot, currentEntity) {
  const changes = {};

  EDITABLE_FIELDS.forEach((field) => {
    if (!originalSnapshot) return;

    if (isFieldChanged(originalSnapshot[field], currentEntity?.[field], field)) {
      changes[field] = normalizeEditableValue(field, currentEntity?.[field]);
    }
  });

  return changes;
}

export function hasChangesObject(changes) {
  return Object.keys(changes || {}).length > 0;
}
