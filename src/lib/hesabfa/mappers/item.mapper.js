// lib/hesabfa/mappers/item.mapper.js

// ---------- Helpers ----------

function toText(value) {
  return value == null ? "" : String(value).trim();
}

function toFiniteNumber(value) {
  if (
    value === null ||
    value === undefined ||
    (typeof value === "string" && value.trim() === "")
  ) {
    return null;
  }

  if (
    typeof value !== "number" &&
    typeof value !== "string"
  ) {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number) ? number : null;
}

function toPositiveInteger(value) {
  const number = toFiniteNumber(value);

  return Number.isSafeInteger(number) && number > 0
    ? number
    : null;
}

function normalizeSourceId(value) {
  if (
    typeof value !== "string" &&
    typeof value !== "number"
  ) {
    return null;
  }

  const text = toText(value);

  if (!/^\d+$/.test(text)) return null;

  const normalized = text.replace(/^0+/, "");

  return normalized || null;
}

function normalizeActive(value) {
  if (typeof value === "boolean") return value;

  if (value === 0 || value === 1) {
    return value === 1;
  }

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();

    if (normalized === "false" || normalized === "0") {
      return false;
    }

    if (normalized === "true" || normalized === "1") {
      return true;
    }
  }

  return true;
}

function inspectPrice(value) {
  const missing =
    value === null ||
    value === undefined ||
    (typeof value === "string" && value.trim() === "");

  if (missing) {
    return {
      value: null,
      status: "missing",
    };
  }

  const number = toFiniteNumber(value);

  if (number === null) {
    return {
      value: null,
      status: "invalid",
    };
  }

  if (number < 0) {
    return {
      value: number,
      status: "negative",
    };
  }

  if (number === 0) {
    return {
      value: 0,
      status: "zero",
    };
  }

  return {
    value: number,
    status: "valid",
  };
}

// ---------- Tag ----------

export function parseHesabfaTag(tag) {
  const empty = {
    sourceProductId: null,
    sourceAttributeId: null,
  };

  if (tag === null || tag === undefined || tag === "") {
    return empty;
  }

  let parsed;

  if (typeof tag === "string") {
    try {
      parsed = JSON.parse(tag);
    } catch {
      return empty;
    }
  } else {
    parsed = tag;
  }

  if (
    !parsed ||
    typeof parsed !== "object" ||
    Array.isArray(parsed)
  ) {
    return empty;
  }

  return {
    sourceProductId: normalizeSourceId(
      parsed.id_product
    ),

    // شناسه صفر، تنوع محسوب نمی‌شود.
    sourceAttributeId: normalizeSourceId(
      parsed.id_attribute
    ),
  };
}

// ---------- Item ----------

export function normalizeHesabfaItem(item) {
  const source =
    item &&
    typeof item === "object" &&
    !Array.isArray(item)
      ? item
      : {};

  const tag = parseHesabfaTag(source.Tag);

  const sourceAttributeId = toPositiveInteger(
    tag.sourceAttributeId
  );

  const hasSourceProduct = Boolean(tag.sourceProductId);
  const hasAttribute = sourceAttributeId !== null;

  const sellPrice = inspectPrice(source.SellPrice);
  const buyPrice = inspectPrice(source.BuyPrice);

  const rawItemType = toFiniteNumber(source.ItemType);

  return {
    itemId: toPositiveInteger(source.Id),

    code: toText(source.Code),
    productCode: toText(source.ProductCode),
    barcode: toText(source.Barcode),

    name: toText(source.Name),

    itemType: Number.isSafeInteger(rawItemType)
      ? rawItemType
      : null,

    unit: toText(source.Unit),

    // تبدیل واحد پول در money.mapper انجام می‌شود.
    buyPrice: buyPrice.value,
    sellPrice: sellPrice.value,

    buyPriceStatus: buyPrice.status,
    sellPriceStatus: sellPrice.status,

    // مقدار مفقود با موجودی واقعی صفر تفاوت دارد.
    stock: toFiniteNumber(source.Stock),

    active: normalizeActive(source.Active),

    nodeId: toPositiveInteger(source.NodeId),
    nodeName: toText(source.NodeName),
    nodeFamily: toText(source.NodeFamily),

    description: toText(source.Description),

    priceList: Array.isArray(source.PriceList)
      ? source.PriceList
      : [],

    sourceProductId: tag.sourceProductId,
    sourceAttributeId,

    isVariant: hasSourceProduct && hasAttribute,
    isParent: hasSourceProduct && !hasAttribute,
  };
}