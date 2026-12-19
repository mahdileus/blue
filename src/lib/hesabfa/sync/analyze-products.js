import connectToDB from "@/configs/db";
import Product from "@/models/Product";
import Category from "@/models/Category";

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
    hesabfaToSitePrice,
} from "../mappers/money.mapper";

function normalizeNumber(value) {
    const number = Number(value || 0);
    return Number.isFinite(number) ? number : 0;
}

function isSameNumber(a, b) {
    return normalizeNumber(a) === normalizeNumber(b);
}

async function findCategoryForItem(item) {
    if (!item) return null;

    if (item.nodeId != null) {
        const byNodeId = await Category.findOne({
            hesabfaNodeId: item.nodeId,
        })
            .select("_id title hesabfaNodeId hesabfaNodeName hesabfaFullPath")
            .lean();

        if (byNodeId) return byNodeId;
    }

    if (item.nodeFamily) {
        const byPath = await Category.findOne({
            hesabfaFullPath: item.nodeFamily,
        })
            .select("_id title hesabfaNodeId hesabfaNodeName hesabfaFullPath")
            .lean();

        if (byPath) return byPath;
    }

    if (item.nodeName) {
        const byName = await Category.findOne({
            hesabfaNodeName: item.nodeName,
        })
            .select("_id title hesabfaNodeId hesabfaNodeName hesabfaFullPath")
            .lean();

        if (byName) return byName;
    }

    return null;
}

async function findExistingProduct(group) {
    const sourceProductId = group.sourceProductId;

    if (sourceProductId) {
        const bySourceProductId = await Product.findOne({
            "hesabfa.sourceProductId": String(sourceProductId),
        }).lean();

        if (bySourceProductId) {
            return bySourceProductId;
        }
    }

    if (group.parent?.itemId != null) {
        const byItemId = await Product.findOne({
            "hesabfa.itemId": group.parent.itemId,
        }).lean();

        if (byItemId) {
            return byItemId;
        }
    }

    if (group.parent?.code) {
        const byCode = await Product.findOne({
            "hesabfa.code": group.parent.code,
        }).lean();

        if (byCode) {
            return byCode;
        }
    }

    return null;
}

function getSimpleChanges(existingProduct, item, stockIndex) {
    const changes = [];

    const targetPrice = hesabfaToSitePrice(item.sellPrice);
    const targetStock = stockIndex.get(item.code)?.quantity ?? 0;

    if (!isSameNumber(existingProduct.price, targetPrice)) {
        changes.push({
            field: "price",
            from: existingProduct.price ?? 0,
            to: targetPrice,
        });
    }

    if (!isSameNumber(existingProduct.stock, targetStock)) {
        changes.push({
            field: "stock",
            from: existingProduct.stock ?? 0,
            to: targetStock,
        });
    }

    if (
        String(existingProduct?.hesabfa?.code || "") !==
        String(item.code || "")
    ) {
        changes.push({
            field: "hesabfa.code",
            from: existingProduct?.hesabfa?.code || "",
            to: item.code || "",
        });
    }

    if (
        String(existingProduct?.hesabfa?.productCode || "") !==
        String(item.productCode || "")
    ) {
        changes.push({
            field: "hesabfa.productCode",
            from: existingProduct?.hesabfa?.productCode || "",
            to: item.productCode || "",
        });
    }

    if (
        String(existingProduct?.hesabfa?.barcode || "") !==
        String(item.barcode || "")
    ) {
        changes.push({
            field: "hesabfa.barcode",
            from: existingProduct?.hesabfa?.barcode || "",
            to: item.barcode || "",
        });
    }

    return changes;
}

function normalizeString(value) {
    return value == null
        ? ""
        : String(value).trim();
}

function findMatchingVariant(
    existingVariants,
    hesabfaVariant
) {
    const sourceAttributeId =
        normalizeString(
            hesabfaVariant.sourceAttributeId
        );

    const itemId =
        Number(hesabfaVariant.itemId);

    const code =
        normalizeString(
            hesabfaVariant.code
        );

    const productCode =
        normalizeString(
            hesabfaVariant.productCode
        );

    const barcode =
        normalizeString(
            hesabfaVariant.barcode
        );

    /*
    |--------------------------------------------------------------------------
    | 1. sourceAttributeId
    |--------------------------------------------------------------------------
    */

    if (sourceAttributeId) {
        const found =
            existingVariants.find(
                (variant) =>
                    normalizeString(
                        variant?.hesabfa
                            ?.sourceAttributeId
                    ) === sourceAttributeId
            );

        if (found) {
            return {
                variant: found,
                matchedBy:
                    "sourceAttributeId",
            };
        }
    }

    /*
    |--------------------------------------------------------------------------
    | 2. itemId
    |--------------------------------------------------------------------------
    */

    if (
        Number.isFinite(itemId) &&
        itemId > 0
    ) {
        const found =
            existingVariants.find(
                (variant) =>
                    Number(
                        variant?.hesabfa?.itemId
                    ) === itemId
            );

        if (found) {
            return {
                variant: found,
                matchedBy: "itemId",
            };
        }
    }

    /*
    |--------------------------------------------------------------------------
    | 3. حسابفا Code
    |--------------------------------------------------------------------------
    */

    if (code) {
        const found =
            existingVariants.find(
                (variant) =>
                    normalizeString(
                        variant?.hesabfa?.code
                    ) === code
            );

        if (found) {
            return {
                variant: found,
                matchedBy:
                    "hesabfa.code",
            };
        }
    }

    /*
    |--------------------------------------------------------------------------
    | 4. ProductCode
    |--------------------------------------------------------------------------
    */

    if (productCode) {
        const found =
            existingVariants.find(
                (variant) =>
                    normalizeString(
                        variant?.hesabfa
                            ?.productCode
                    ) === productCode ||
                    normalizeString(
                        variant?.sku
                    ) === productCode
            );

        if (found) {
            return {
                variant: found,
                matchedBy:
                    "productCode",
            };
        }
    }

    /*
    |--------------------------------------------------------------------------
    | 5. Barcode
    |--------------------------------------------------------------------------
    */

    if (barcode) {
        const found =
            existingVariants.find(
                (variant) =>
                    normalizeString(
                        variant?.hesabfa
                            ?.barcode
                    ) === barcode
            );

        if (found) {
            return {
                variant: found,
                matchedBy:
                    "barcode",
            };
        }
    }

    /*
    |--------------------------------------------------------------------------
    | 6. SKU / Code
    |--------------------------------------------------------------------------
    */

    if (code) {
        const found =
            existingVariants.find(
                (variant) =>
                    normalizeString(
                        variant?.sku
                    ) === code
            );

        if (found) {
            return {
                variant: found,
                matchedBy: "sku",
            };
        }
    }

    return {
        variant: null,
        matchedBy: null,
    };
}
function getVariableChanges(
    existingProduct,
    group,
    stockIndex
) {
    const changes = [];

    const existingVariants =
        Array.isArray(existingProduct.variants)
            ? existingProduct.variants
            : [];

    for (const hesabfaVariant of group.variants) {
        const {
            variant: existingVariant,
            matchedBy,
        } = findMatchingVariant(
            existingVariants,
            hesabfaVariant
        );

        const sourceAttributeId =
            normalizeString(
                hesabfaVariant.sourceAttributeId
            );

        // Variant جدید
        if (!existingVariant) {
            changes.push({
                field: "variant",
                action: "create",

                sourceAttributeId,

                itemId:
                    hesabfaVariant.itemId,

                code:
                    hesabfaVariant.code,

                productCode:
                    hesabfaVariant.productCode,

                barcode:
                    hesabfaVariant.barcode,

                name:
                    hesabfaVariant.name,
            });

            continue;
        }

        // قیمت
        const targetPrice =
            hesabfaToSitePrice(
                hesabfaVariant.sellPrice
            );

        if (
            !isSameNumber(
                existingVariant.price,
                targetPrice
            )
        ) {
            changes.push({
                field: "variant.price",
                sourceAttributeId,
                matchedBy,

                from:
                    existingVariant.price ?? 0,

                to:
                    targetPrice,
            });
        }

        // موجودی
        const targetStock =
            stockIndex.get(
                hesabfaVariant.code
            )?.quantity ?? 0;

        if (
            !isSameNumber(
                existingVariant.stock,
                targetStock
            )
        ) {
            changes.push({
                field: "variant.stock",
                sourceAttributeId,
                matchedBy,

                from:
                    existingVariant.stock ?? 0,

                to:
                    targetStock,
            });
        }

        // itemId
        if (
            Number(
                existingVariant?.hesabfa?.itemId || 0
            ) !==
            Number(
                hesabfaVariant.itemId || 0
            )
        ) {
            changes.push({
                field:
                    "variant.hesabfa.itemId",

                sourceAttributeId,
                matchedBy,

                from:
                    existingVariant?.hesabfa?.itemId ?? null,

                to:
                    hesabfaVariant.itemId,
            });
        }

        // code
        if (
            normalizeString(
                existingVariant?.hesabfa?.code
            ) !==
            normalizeString(
                hesabfaVariant.code
            )
        ) {
            changes.push({
                field:
                    "variant.hesabfa.code",

                sourceAttributeId,
                matchedBy,

                from:
                    existingVariant?.hesabfa?.code || "",

                to:
                    hesabfaVariant.code || "",
            });
        }

        // productCode
        if (
            normalizeString(
                existingVariant?.hesabfa?.productCode
            ) !==
            normalizeString(
                hesabfaVariant.productCode
            )
        ) {
            changes.push({
                field:
                    "variant.hesabfa.productCode",

                sourceAttributeId,
                matchedBy,

                from:
                    existingVariant?.hesabfa?.productCode || "",

                to:
                    hesabfaVariant.productCode || "",
            });
        }

        // barcode
        if (
            normalizeString(
                existingVariant?.hesabfa?.barcode
            ) !==
            normalizeString(
                hesabfaVariant.barcode
            )
        ) {
            changes.push({
                field:
                    "variant.hesabfa.barcode",

                sourceAttributeId,
                matchedBy,

                from:
                    existingVariant?.hesabfa?.barcode || "",

                to:
                    hesabfaVariant.barcode || "",
            });
        }

        // sourceProductId
        if (
            normalizeString(
                existingVariant?.hesabfa?.sourceProductId
            ) !==
            normalizeString(
                hesabfaVariant.sourceProductId
            )
        ) {
            changes.push({
                field:
                    "variant.hesabfa.sourceProductId",

                sourceAttributeId,
                matchedBy,

                from:
                    existingVariant?.hesabfa?.sourceProductId || "",

                to:
                    hesabfaVariant.sourceProductId || "",
            });
        }

        // sourceAttributeId
        if (
            normalizeString(
                existingVariant?.hesabfa?.sourceAttributeId
            ) !==
            sourceAttributeId
        ) {
            changes.push({
                field:
                    "variant.hesabfa.sourceAttributeId",

                sourceAttributeId,
                matchedBy,

                from:
                    existingVariant?.hesabfa?.sourceAttributeId || "",

                to:
                    sourceAttributeId,
            });
        }
    }

    return changes;
}
export async function analyzeHesabfaProducts() {
    await connectToDB();

    console.log("[HESABFA_ANALYZE] fetching items...");

    const items = await getAllItems({
        batchSize: 100,
        delayMs: 350,
    });

    console.log(
        `[HESABFA_ANALYZE] items fetched: ${items.length}`
    );

    console.log("[HESABFA_ANALYZE] fetching quantities...");

    const quantities = await getItemQuantities([]);

    console.log(
        `[HESABFA_ANALYZE] quantities fetched: ${Array.isArray(quantities)
            ? quantities.length
            : quantities?.List?.length || 0
        }`
    );

    const groups = groupHesabfaProducts(items);
    const debugGroups = groups.filter(
    g =>
        [
            "38951",
            "52750",
            "283263"
        ].includes(String(g.sourceProductId))
);


console.log(
    "DEBUG_PARENT_ERROR",
    JSON.stringify(
        debugGroups,
        null,
        2
    )
);

    const stockList = Array.isArray(quantities)
        ? quantities
        : quantities?.List || [];

    const stockIndex = createStockIndex(stockList);

    const result = {
        stats: {
            rawItems: items.length,
            groups: groups.length,
            create: 0,
            update: 0,
            unchanged: 0,
            error: 0,
        },

        create: [],
        update: [],
        unchanged: [],
        error: [],
    };

    for (const group of groups) {
        try {
            const parent = group.parent;

            if (!parent) {
                result.stats.error++;

                result.error.push({
                    sourceProductId: group.sourceProductId,
                    code: "PARENT_NOT_FOUND",
                    message: "برای این گروه محصول والد حسابفا پیدا نشد",
                });

                continue;
            }

            const category = await findCategoryForItem(parent);

            if (!category) {
                result.stats.error++;

                result.error.push({
                    sourceProductId: group.sourceProductId,
                    itemId: parent.itemId,
                    name: parent.name,
                    nodeId: parent.nodeId,
                    nodeName: parent.nodeName,
                    nodeFamily: parent.nodeFamily,
                    code: "CATEGORY_NOT_FOUND",
                    message: "دسته‌بندی متناظر در سایت پیدا نشد",
                });

                continue;
            }

            const existingProduct =
                await findExistingProduct(group);

            if (!existingProduct) {
                result.stats.create++;

                result.create.push({
                    sourceProductId: group.sourceProductId,
                    type: group.type,
                    name: parent.name,
                    itemId: parent.itemId,
                    code: parent.code,
                    category: {
                        id: String(category._id),
                        title: category.title,
                    },
                    variantsCount:
                        group.type === "variable"
                            ? group.variants.length
                            : 0,
                });

                continue;
            }

            let changes = [];

            if (group.type === "variable") {
                changes = getVariableChanges(
                    existingProduct,
                    group,
                    stockIndex
                );
            } else {
                changes = getSimpleChanges(
                    existingProduct,
                    parent,
                    stockIndex
                );
            }

            if (changes.length === 0) {
                result.stats.unchanged++;

                result.unchanged.push({
                    productId: String(existingProduct._id),
                    sourceProductId: group.sourceProductId,
                    name: existingProduct.title,
                });

                continue;
            }

            result.stats.update++;

            result.update.push({
                productId: String(existingProduct._id),
                sourceProductId: group.sourceProductId,
                name: existingProduct.title,
                type: group.type,
                changes,
            });
        } catch (error) {
            result.stats.error++;

            result.error.push({
                sourceProductId: group.sourceProductId,
                code: "ANALYZE_FAILED",
                message:
                    error?.message ||
                    "خطا هنگام تحلیل محصول",
            });
        }
    }

    return result;
}