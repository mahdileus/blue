import "server-only";

import crypto from "node:crypto";

import connectToDB from "@/configs/db";
import Product from "@/models/Product";

import {
  getAllItems,
  getItemQuantities,
} from "@/lib/hesabfa/index.js";

import { calcFinalPrice } from "@/utils/productPricing";

import { normalizeHesabfaItem } from "../mappers/item.mapper";
import { createStockIndex } from "../mappers/stock.mapper";
import { hesabfaToSitePrice } from "../mappers/money.mapper";

const LOCK_ID = "hesabfa-price-stock-sync";
const LOCK_MS = 5 * 60 * 1000;
const MAX_RUN_MS = 4 * 60 * 1000;
const MAX_SAMPLES_PER_REASON = 3;

// ---------- Helpers ----------

function key(value) {
  return value == null ? "" : String(value).trim();
}

function finiteNumber(value) {
  if (
    value === null ||
    value === undefined ||
    (typeof value === "string" && !value.trim())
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

function positiveId(value) {
  const number = finiteNumber(value);

  return Number.isSafeInteger(number) && number > 0
    ? number
    : null;
}

function nonNegative(value) {
  return Math.max(finiteNumber(value) ?? 0, 0);
}

function syncError(code) {
  const error = new Error(code);
  error.code = code;
  return error;
}

function assertTimeBudget(started) {
  if (Date.now() - started >= MAX_RUN_MS) {
    throw syncError("SYNC_TIME_BUDGET_EXCEEDED");
  }
}

function hasVariants(product) {
  return (
    Array.isArray(product.variants) &&
    product.variants.length > 0
  );
}

// ---------- Hesabfa indexes ----------

function addUnique(index, id, item) {
  // کلید تکراری مبهم است؛ خودکار یکی از موارد انتخاب نمی‌شود.
  if (index.has(id)) {
    index.set(id, null);
  } else {
    index.set(id, item);
  }
}

function makeIndexes(items, stats) {
  const byId = new Map();
  const byCode = new Map();

  for (const raw of items) {
    const item = normalizeHesabfaItem(raw);

    if (item.itemType !== 0) {
      stats.ignoredItemTypes++;
      continue;
    }

    const id = positiveId(item.itemId);
    const code = key(item.code);

    if (id) addUnique(byId, id, item);
    if (code) addUnique(byCode, code, item);
  }

  return { byId, byCode };
}

function findItem(link, indexes) {
  const id = positiveId(link?.itemId);
  const code = key(link?.code);

  if (id && indexes.byId.has(id)) {
    const item = indexes.byId.get(id);

    if (!item) return null;
    if (code && key(item.code) !== code) return null;

    return item;
  }

  const item = code ? indexes.byCode.get(code) : null;

  if (!item) return null;

  if (id && positiveId(item.itemId) !== id) {
    return null;
  }

  return item;
}

// ---------- Price and stock validation ----------

function inspectPrice(item) {
  // mapper جدید مقدار مفقود و نامعتبر را از هم تفکیک می‌کند.
  const mapperStatus = item.sellPriceStatus;

  if (
    ["missing", "invalid", "negative", "zero"].includes(
      mapperStatus
    )
  ) {
    return { value: null, reason: mapperStatus };
  }

  const raw = item.sellPrice;

  if (
    raw === null ||
    raw === undefined ||
    (typeof raw === "string" && !raw.trim())
  ) {
    return { value: null, reason: "missing" };
  }

  const number = finiteNumber(raw);

  if (number === null) {
    return { value: null, reason: "invalid" };
  }

  if (number < 0) {
    return { value: null, reason: "negative" };
  }

  if (number === 0) {
    return { value: null, reason: "zero" };
  }

  // خطای پرتاب‌شده از mapper پول پنهان نمی‌شود.
  const converted = hesabfaToSitePrice(number);

  if (
    typeof converted !== "number" ||
    !Number.isFinite(converted) ||
    converted <= 0
  ) {
    return { value: null, reason: "conversionInvalid" };
  }

  return { value: converted, reason: null };
}

function getStock(item, stockIndex) {
  const code = key(item.code);

  if (!code || !stockIndex.has(code)) return null;

  const quantity = finiteNumber(
    stockIndex.get(code)?.quantity
  );

  // مقدار مفقود یا منفی به صفر تبدیل نمی‌شود.
  return quantity !== null && quantity >= 0
    ? quantity
    : null;
}

function recordPriceIssue(stats, samples, reason, context) {
  stats.missingPrice++;
  stats.priceIssues[reason]++;

  if (samples[reason].length < MAX_SAMPLES_PER_REASON) {
    samples[reason].push(context);
  }
}

// ---------- Derived fields ----------

function calculateTotals(product) {
  const variable = hasVariants(product);

  const totalStock = variable
    ? product.variants.reduce(
        (sum, variant) => sum + nonNegative(variant.stock),
        0
      )
    : nonNegative(product.stock);

  const regularFallback = calcFinalPrice(
    product.price,
    product.discountPercent
  );

  const partnerFallback =
    nonNegative(product.partnerPrice) > 0
      ? calcFinalPrice(
          product.partnerPrice,
          product.partnerDiscountPercent
        )
      : regularFallback;

  const regularPrices = [];
  const partnerPrices = [];

  if (variable) {
    for (const variant of product.variants) {
      const basePrice =
        nonNegative(variant.price) > 0
          ? variant.price
          : product.price;

      const regular = calcFinalPrice(
        basePrice,
        variant.discountPercent
      );

      const partner =
        nonNegative(variant.partnerPrice) > 0
          ? calcFinalPrice(
              variant.partnerPrice,
              variant.partnerDiscountPercent
            )
          : regular;

      // مطابق منطق بازه‌ها در مدل فعلی
      if (regular > 0) regularPrices.push(regular);
      if (partner > 0) partnerPrices.push(partner);
    }
  } else {
    regularPrices.push(regularFallback);
    partnerPrices.push(partnerFallback);
  }

  function range(values, fallback) {
    return values.length
      ? {
          min: Math.min(...values),
          max: Math.max(...values),
        }
      : { min: fallback, max: fallback };
  }

  const regularRange = range(regularPrices, regularFallback);
  const partnerRange = range(partnerPrices, partnerFallback);

  return {
    isVariable: variable,
    stock: totalStock,
    totalStock,
    status: totalStock > 0 ? "in_stock" : "out_of_stock",

    "priceRange.min": regularRange.min,
    "priceRange.max": regularRange.max,

    "partnerPriceRange.min": partnerRange.min,
    "partnerPriceRange.max": partnerRange.max,
  };
}

function getPath(object, path) {
  return path.split(".").reduce(
    (value, part) => value?.[part],
    object
  );
}

// ---------- Lock ----------

async function acquireLock(collection, owner) {
  try {
    await collection.insertOne({
      _id: LOCK_ID,
      owner: "",
      expiresAt: new Date(0),
    });
  } catch (error) {
    if (error.code !== 11000) throw error;
  }

  const now = new Date();

  const result = await collection.findOneAndUpdate(
    {
      _id: LOCK_ID,
      expiresAt: { $lte: now },
    },
    {
      $set: {
        owner,
        expiresAt: new Date(now.getTime() + LOCK_MS),
      },
    },
    { returnDocument: "after" }
  );

  const lock = result?.value ?? result;
  return lock?.owner === owner;
}

async function assertLockOwned(collection, owner) {
  const lock = await collection.findOne(
    {
      _id: LOCK_ID,
      owner,
      expiresAt: { $gt: new Date() },
    },
    { projection: { _id: 1 } }
  );

  if (!lock) {
    throw syncError("SYNC_LOCK_LOST");
  }
}

async function releaseLock(collection, owner) {
  await collection.updateOne(
    { _id: LOCK_ID, owner },
    {
      $set: {
        owner: "",
        expiresAt: new Date(0),
      },
    }
  );
}

// ---------- Synchronization ----------

export async function syncHesabfaPriceStock({
  dryRun = false,
} = {}) {
  if (typeof dryRun !== "boolean") {
    throw syncError("INVALID_DRY_RUN_VALUE");
  }

  await connectToDB();

  const collection = Product.db.collection(
    "hesabfa_sync_locks"
  );

  const owner = crypto.randomUUID();

  if (!(await acquireLock(collection, owner))) {
    return {
      success: true,
      dryRun,
      skipped: true,
      reason: "SYNC_ALREADY_RUNNING",
    };
  }

  const started = Date.now();
  let cursor;

  const stats = {
    fetched: 0,
    examined: 0,
    updated: 0,
    wouldUpdate: 0,
    unchanged: 0,
    skipped: 0,
    conflicts: 0,
    errors: 0,

    unmatchedItems: 0,
    ignoredItemTypes: 0,
    missingStock: 0,

    // برای سازگاری با گزارش قبلی: مجموع تمام قیمت‌های ردشده
    missingPrice: 0,

    priceIssues: {
      missing: 0,
      invalid: 0,
      negative: 0,
      zero: 0,
      conversionInvalid: 0,
    },
  };

  const priceIssueSamples = {
    missing: [],
    invalid: [],
    negative: [],
    zero: [],
    conversionInvalid: [],
  };

  try {
    const [rawItems, rawQuantities] = await Promise.all([
      getAllItems({
        batchSize: 100,
        delayMs: 350,
      }),
      getItemQuantities([]),
    ]);

    assertTimeBudget(started);
    await assertLockOwned(collection, owner);

    const quantities = Array.isArray(rawQuantities)
      ? rawQuantities
      : rawQuantities?.List;

    if (
      !Array.isArray(rawItems) ||
      rawItems.length === 0 ||
      !Array.isArray(quantities)
    ) {
      throw syncError("INVALID_HESABFA_RESPONSE");
    }

    stats.fetched = rawItems.length;

    const indexes = makeIndexes(rawItems, stats);
    const stockIndex = createStockIndex(quantities);

    if (!stockIndex.size) {
      throw syncError("EMPTY_HESABFA_STOCK_RESPONSE");
    }

    cursor = Product.find({
      $or: [
        { "hesabfa.itemId": { $gt: 0 } },
        {
          "hesabfa.code": {
            $exists: true,
            $nin: [null, ""],
          },
        },
        { "variants.hesabfa.itemId": { $gt: 0 } },
        {
          "variants.hesabfa.code": {
            $exists: true,
            $nin: [null, ""],
          },
        },
      ],
    }).cursor();

    for await (const product of cursor) {
      assertTimeBudget(started);
      stats.examined++;

      try {
        const set = {};
        const filters = [];

        const copy = product.toObject({
          virtuals: false,
        });

        const variable = hasVariants(copy);
        let matchedItems = 0;

        function inspectTarget(target, variantId = null) {
          const item = findItem(target.hesabfa, indexes);

          if (!item) {
            stats.unmatchedItems++;
            return null;
          }

          matchedItems++;

          const price = inspectPrice(item);
          const stock = getStock(item, stockIndex);

          if (price.reason) {
            recordPriceIssue(
              stats,
              priceIssueSamples,
              price.reason,
              {
                productId: String(product._id),
                variantId: variantId ? String(variantId) : null,
                itemId: item.itemId,
                code: item.code,
                name: item.name,
                sellPrice: item.sellPrice,
                priceListCount: item.priceList?.length || 0,
              }
            );
          }

          if (stock === null) stats.missingStock++;

          const changes = {};

          if (
            price.value !== null &&
            finiteNumber(target.price) !== price.value
          ) {
            changes.price = price.value;
          }

          if (
            stock !== null &&
            finiteNumber(target.stock) !== stock
          ) {
            changes.stock = stock;
          }

          return changes;
        }

        if (!variable) {
          const changes = inspectTarget(copy);

          if (changes) {
            Object.assign(set, changes);
            Object.assign(copy, changes);
          }
        } else {
          for (const variant of copy.variants) {
            const changes = inspectTarget(
              variant,
              variant._id
            );

            if (!changes || !Object.keys(changes).length) {
              continue;
            }

            const tag = `v${filters.length}`;

            filters.push({
              [`${tag}._id`]: variant._id,
            });

            for (const [field, value] of Object.entries(changes)) {
              set[`variants.$[${tag}].${field}`] = value;
              variant[field] = value;
            }
          }
        }

        if (matchedItems === 0) {
          stats.skipped++;
          continue;
        }

        // حتی بدون تغییر قیمت پایه، فیلدهای مشتق‌شده بررسی شوند.
        const totals = calculateTotals(copy);

        for (const [path, value] of Object.entries(totals)) {
          if (getPath(product, path) !== value) {
            set[path] = value;
          }
        }

        if (!Object.keys(set).length) {
          stats.unchanged++;
          continue;
        }

        assertTimeBudget(started);

        if (dryRun) {
          stats.wouldUpdate++;
          continue;
        }

        await assertLockOwned(collection, owner);
        assertTimeBudget(started);

        const options = {
          runValidators: true,
          timestamps: true,
        };

        if (filters.length) {
          options.arrayFilters = filters;
        }

        const result = await Product.updateOne(
          {
            _id: product._id,

            // اگر پس از خواندن، محصول تغییر کرده باشد،
            // تغییرات جدید با snapshot قدیمی بازنویسی نشوند.
            updatedAt: product.updatedAt,
          },
          { $set: set },
          options
        );

        if (result.matchedCount !== 1) {
          stats.conflicts++;
          stats.skipped++;
          continue;
        }

        if (result.modifiedCount > 0) {
          stats.updated++;
        } else {
          stats.unchanged++;
        }
      } catch (error) {
        if (
          error?.code === "SYNC_TIME_BUDGET_EXCEEDED" ||
          error?.code === "SYNC_LOCK_LOST"
        ) {
          throw error;
        }

        stats.errors++;

        console.error("[HESABFA_PRICE_STOCK_ITEM]", {
          productId: String(product._id),
          message: error?.message || "Unknown error",
        });
      }
    }

    return {
      success: stats.errors === 0,
      dryRun,
      stats,
      priceIssueSamples,
      durationMs: Date.now() - started,
    };
  } finally {
    if (cursor) {
      try {
        await cursor.close();
      } catch (error) {
        console.error(
          "[HESABFA_CURSOR_CLOSE]",
          error?.message
        );
      }
    }

    try {
      await releaseLock(collection, owner);
    } catch (error) {
      console.error(
        "[HESABFA_LOCK_RELEASE]",
        error?.message
      );
    }
  }
}