import connectToDB from "@/configs/db";
import Product from "@/models/Product";

import { getAllItems, getItemQuantities } from "@/lib/hesabfa/index.js";
import { normalizeHesabfaItem } from "../mappers/item.mapper";
import { createStockIndex } from "../mappers/stock.mapper";
import { hesabfaToSitePrice } from "../mappers/money.mapper";

function text(value) {
  return value == null ? "" : String(value).trim();
}

function number(value) {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
}

function positiveId(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function normalizeQuantityResult(result) {
  if (Array.isArray(result)) return result;
  if (Array.isArray(result?.List)) return result.List;
  return [];
}

function buildSourceIndexes(items) {
  const byItemId = new Map();
  const byCode = new Map();

  for (const raw of items) {
    const item = normalizeHesabfaItem(raw);
    if (Number.isFinite(item.itemId) && item.itemId > 0) byItemId.set(item.itemId, item);
    if (item.code) byCode.set(item.code, item);
  }

  return { byItemId, byCode };
}

function findSourceItem(hesabfa, indexes) {
  const itemId = positiveId(hesabfa?.itemId);
  if (itemId && indexes.byItemId.has(itemId)) return indexes.byItemId.get(itemId);

  const code = text(hesabfa?.code);
  if (code && indexes.byCode.has(code)) return indexes.byCode.get(code);

  return null;
}

function getStock(item, stockIndex) {
  if (!item?.code) return 0;
  return Math.max(0, number(stockIndex.get(item.code)?.quantity));
}

/**
 * Lightweight Hesabfa -> site synchronization.
 * Hesabfa owns only price/stock here. Site content, SEO, images, discounts,
 * partner prices, category and publication state are intentionally untouched.
 */
export async function syncHesabfaInventory({
  dryRun = true,
  onProgress = null,
  shouldContinue = null,
  progressEvery = 25,
} = {}) {
  await connectToDB();

  const [rawItems, quantityResult] = await Promise.all([
    getAllItems({ batchSize: 100, delayMs: 350 }),
    getItemQuantities([]),
  ]);

  const quantities = normalizeQuantityResult(quantityResult);
  const indexes = buildSourceIndexes(rawItems);
  const stockIndex = createStockIndex(quantities);

  const products = await Product.find({
    $or: [
      { "hesabfa.itemId": { $exists: true, $ne: null } },
      { "hesabfa.code": { $exists: true, $nin: [null, ""] } },
      { "variants.hesabfa.itemId": { $exists: true, $ne: null } },
      { "variants.hesabfa.code": { $exists: true, $nin: [null, ""] } },
    ],
  });

  const report = {
    success: true,
    dryRun,
    sourceItems: rawItems.length,
    sourceQuantities: quantities.length,
    products: products.length,
    stats: {
      processed: 0,
      matched: 0,
      updated: 0,
      unchanged: 0,
      unmatched: 0,
      failed: 0,
      simpleUpdated: 0,
      variableUpdated: 0,
      priceChanges: 0,
      stockChanges: 0,
      matchedVariants: 0,
      unmatchedVariants: 0,
      staleStockZeroed: 0,
    },
    errors: [],
  };

  let stopped = false;

  for (const product of products) {
    if (typeof shouldContinue === "function" && report.stats.processed % progressEvery === 0) {
      const canContinue = await shouldContinue(report);
      if (!canContinue) {
        stopped = true;
        break;
      }
    }

    try {
      let matched = false;
      let changed = false;
      let priceChanged = false;
      let stockChanged = false;
      const now = new Date();

      if (Array.isArray(product.variants) && product.variants.length > 0) {
        for (const variant of product.variants) {
          const item = findSourceItem(variant.hesabfa, indexes);
          if (!item) {
            report.stats.unmatchedVariants += 1;

            // A previously linked Hesabfa variant disappeared from the full source list.
            // Keep the site content/variant, but make it unsellable until Catalog Sync
            // resolves whether it was deleted, deactivated or remapped in Hesabfa.
            if (number(variant.stock) !== 0) {
              changed = true;
              stockChanged = true;
              report.stats.staleStockZeroed += 1;
              if (!dryRun) variant.stock = 0;
            }

            if (text(variant.hesabfa?.syncError) !== "HESABFA_ITEM_NOT_FOUND") {
              changed = true;
            }
            if (!dryRun && variant.hesabfa) {
              variant.hesabfa.lastSyncAt = now;
              variant.hesabfa.syncError = "HESABFA_ITEM_NOT_FOUND";
            }
            continue;
          }

          matched = true;
          report.stats.matchedVariants += 1;

          const nextPrice = hesabfaToSitePrice(item.sellPrice);
          const nextStock = getStock(item, stockIndex);

          if (number(variant.price) !== nextPrice) {
            changed = true;
            priceChanged = true;
            if (!dryRun) variant.price = nextPrice;
          }

          if (number(variant.stock) !== nextStock) {
            changed = true;
            stockChanged = true;
            if (!dryRun) variant.stock = nextStock;
          }

          if (text(variant.hesabfa?.syncError)) {
            changed = true;
          }
          if (!dryRun) {
            variant.hesabfa.lastSyncAt = now;
            variant.hesabfa.syncError = "";
          }
        }

        if (changed) report.stats.variableUpdated += 1;
      } else {
        const item = findSourceItem(product.hesabfa, indexes);
        if (item) {
          matched = true;
          const nextPrice = hesabfaToSitePrice(item.sellPrice);
          const nextStock = getStock(item, stockIndex);

          if (number(product.price) !== nextPrice) {
            changed = true;
            priceChanged = true;
            if (!dryRun) product.price = nextPrice;
          }

          if (number(product.stock) !== nextStock) {
            changed = true;
            stockChanged = true;
            if (!dryRun) product.stock = nextStock;
          }

          if (text(product.hesabfa?.syncError)) {
            changed = true;
          }
          if (!dryRun) {
            product.hesabfa.lastSyncAt = now;
            product.hesabfa.syncError = "";
          }

          if (changed) report.stats.simpleUpdated += 1;
        } else {
          if (number(product.stock) !== 0) {
            changed = true;
            stockChanged = true;
            report.stats.staleStockZeroed += 1;
            if (!dryRun) product.stock = 0;
          }

          if (text(product.hesabfa?.syncError) !== "HESABFA_ITEM_NOT_FOUND") {
            changed = true;
          }
          if (!dryRun && product.hesabfa) {
            product.hesabfa.lastSyncAt = now;
            product.hesabfa.syncError = "HESABFA_ITEM_NOT_FOUND";
          }

          if (changed) report.stats.simpleUpdated += 1;
        }
      }

      report.stats.processed += 1;

      if (!matched) report.stats.unmatched += 1;
      else report.stats.matched += 1;

      if (!changed) {
        if (matched) report.stats.unchanged += 1;
        continue;
      }

      if (priceChanged) report.stats.priceChanges += 1;
      if (stockChanged) report.stats.stockChanges += 1;

      if (!dryRun) {
        // Runs Product pre-save derived-field logic but skips expensive category/property validation.
        await product.save({ validateBeforeSave: false });
      }

      report.stats.updated += 1;
    } catch (error) {
      report.stats.processed += 1;
      report.stats.failed += 1;
      report.errors.push({
        productId: String(product._id),
        title: product.title,
        code: error?.code || "INVENTORY_SYNC_FAILED",
        message: error?.message || "Inventory sync failed",
      });
    }

    if (
      typeof onProgress === "function" &&
      (report.stats.processed % progressEvery === 0 || report.stats.processed === products.length)
    ) {
      await onProgress(report);
    }
  }

  report.stopped = stopped;
  report.success = report.stats.failed === 0 && !stopped;

  if (typeof onProgress === "function") {
    await onProgress(report);
  }

  return report;
}
