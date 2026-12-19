import connectToDB from "@/configs/db";

import Product from "@/models/Product";
import Category from "@/models/Category";
import "@/models/Manufacturer";
import "@/models/CategoryProperty";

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


/*
|--------------------------------------------------------------------------
| Helpers
|--------------------------------------------------------------------------
*/

function normalizeString(value) {
    return value == null
        ? ""
        : String(value).trim();
}


function normalizeNumber(value) {
    const number = Number(value || 0);

    return Number.isFinite(number)
        ? number
        : 0;
}
function createSnapshotStockIndex(stocks = {}) {
    const stockIndex = new Map();

    if (
        !stocks ||
        typeof stocks !== "object"
    ) {
        return stockIndex;
    }

    for (
        const [code, quantity]
        of Object.entries(stocks)
    ) {
        const normalizedCode =
            normalizeString(code);

        if (!normalizedCode) {
            continue;
        }

        stockIndex.set(
            normalizedCode,
            {
                code:
                    normalizedCode,

                quantity:
                    Math.max(
                        0,
                        normalizeNumber(
                            quantity
                        )
                    ),
            }
        );
    }

    return stockIndex;
}


function buildProductSlug(group) {
    const sourceId =
        normalizeString(
            group.sourceProductId
        );

    if (sourceId) {
        return `hesabfa-${sourceId}`;
    }

    if (group.parent?.itemId) {
        return `hesabfa-item-${group.parent.itemId}`;
    }

    return `hesabfa-${Date.now()}`;
}


function getVariantName(
    parentName,
    variantName
) {
    const parent =
        normalizeString(parentName);

    const variant =
        normalizeString(variantName);

    if (!variant) {
        return "Variant";
    }

    if (
        parent &&
        variant.startsWith(
            `${parent} - `
        )
    ) {
        return variant
            .slice(
                `${parent} - `.length
            )
            .trim();
    }

    return variant;
}


function buildHesabfaData(item) {
    return {
        itemId:
            item.itemId ?? null,

        code:
            normalizeString(
                item.code
            ) || undefined,

        productCode:
            normalizeString(
                item.productCode
            ) || undefined,

        barcode:
            normalizeString(
                item.barcode
            ) || undefined,

        nodeId:
            item.nodeId ?? null,

        nodeName:
            normalizeString(
                item.nodeName
            ),

        sourceProductId:
            normalizeString(
                item.sourceProductId
            ) || undefined,

        sourceAttributeId:
            normalizeString(
                item.sourceAttributeId
            ) || undefined,

        lastSyncAt:
            new Date(),

        syncError: "",
    };
}


/*
|--------------------------------------------------------------------------
| Category Finder
|--------------------------------------------------------------------------
*/

async function findCategoryForItem(
    item
) {
    if (!item) {
        return null;
    }

    /*
    |--------------------------------------------------------------------------
    | 1. NodeId
    |--------------------------------------------------------------------------
    */

    if (item.nodeId != null) {
        const category =
            await Category.findOne({
                hesabfaNodeId:
                    item.nodeId,
            });

        if (category) {
            return category;
        }
    }

    /*
    |--------------------------------------------------------------------------
    | 2. Full Path
    |--------------------------------------------------------------------------
    */

    if (item.nodeFamily) {
        const category =
            await Category.findOne({
                hesabfaFullPath:
                    item.nodeFamily,
            });

        if (category) {
            return category;
        }
    }

    /*
    |--------------------------------------------------------------------------
    | 3. Node Name
    |--------------------------------------------------------------------------
    |
    | آخرین fallback است.
    |
    */

    if (item.nodeName) {
        const categories =
            await Category.find({
                hesabfaNodeName:
                    item.nodeName,
            }).limit(2);

        /*
        | فقط اگر نتیجه یکتا باشد.
        */

        if (categories.length === 1) {
            return categories[0];
        }
    }

    return null;
}


/*
|--------------------------------------------------------------------------
| Existing Product Finder
|--------------------------------------------------------------------------
|
| این بخش خیلی مهم است.
|
| محصولات قدیمی سایت ممکن است هنوز همه شناسه‌های جدید Hesabfa را نداشته
| باشند، بنابراین چند روش Match داریم.
|
*/

async function findExistingProduct(
    group
) {
    const parent =
        group.parent;

    if (!parent) {
        return {
            product: null,
            matchedBy: null,
        };
    }

    const sourceProductId =
        normalizeString(
            group.sourceProductId
        );

    const productCode =
        normalizeString(
            parent.productCode
        );

    const code =
        normalizeString(
            parent.code
        );

    const barcode =
        normalizeString(
            parent.barcode
        );


    /*
    |--------------------------------------------------------------------------
    | 1. sourceProductId
    |--------------------------------------------------------------------------
    */

    if (sourceProductId) {
        const product =
            await Product.findOne({
                "hesabfa.sourceProductId":
                    sourceProductId,
            });

        if (product) {
            return {
                product,
                matchedBy:
                    "hesabfa.sourceProductId",
            };
        }
    }


    /*
    |--------------------------------------------------------------------------
    | 2. itemId
    |--------------------------------------------------------------------------
    */

    if (parent.itemId != null) {
        const product =
            await Product.findOne({
                "hesabfa.itemId":
                    parent.itemId,
            });

        if (product) {
            return {
                product,
                matchedBy:
                    "hesabfa.itemId",
            };
        }
    }


    /*
    |--------------------------------------------------------------------------
    | 3. Hesabfa Code
    |--------------------------------------------------------------------------
    */

    if (code) {
        const product =
            await Product.findOne({
                "hesabfa.code":
                    code,
            });

        if (product) {
            return {
                product,
                matchedBy:
                    "hesabfa.code",
            };
        }
    }


    /*
    |--------------------------------------------------------------------------
    | 4. Product Code / SKU
    |--------------------------------------------------------------------------
    */

    if (productCode) {
        const product =
            await Product.findOne({
                $or: [
                    {
                        "hesabfa.productCode":
                            productCode,
                    },
                    {
                        sku:
                            productCode,
                    },
                ],
            });

        if (product) {
            return {
                product,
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
        const product =
            await Product.findOne({
                $or: [
                    {
                        "hesabfa.barcode":
                            barcode,
                    },
                    {
                        barcode:
                            barcode,
                    },
                ],
            });

        if (product) {
            return {
                product,
                matchedBy:
                    "barcode",
            };
        }
    }


    /*
    |--------------------------------------------------------------------------
    | 6. Site Code
    |--------------------------------------------------------------------------
    */

    if (code) {
        const product =
            await Product.findOne({
                code,
            });

        if (product) {
            return {
                product,
                matchedBy:
                    "site.code",
            };
        }
    }


    return {
        product: null,
        matchedBy: null,
    };
}


/*
|--------------------------------------------------------------------------
| Existing Variant Finder
|--------------------------------------------------------------------------
*/

function findExistingVariant(
    product,
    hesabfaVariant
) {
    const variants =
        Array.isArray(
            product.variants
        )
            ? product.variants
            : [];

    const sourceAttributeId =
        normalizeString(
            hesabfaVariant
                .sourceAttributeId
        );

    const productCode =
        normalizeString(
            hesabfaVariant
                .productCode
        );

    const code =
        normalizeString(
            hesabfaVariant.code
        );

    const barcode =
        normalizeString(
            hesabfaVariant.barcode
        );

    const itemId =
        Number(
            hesabfaVariant.itemId
        );


    /*
    |--------------------------------------------------------------------------
    | 1. sourceAttributeId
    |--------------------------------------------------------------------------
    */

    if (sourceAttributeId) {
        const variant =
            variants.find(
                (item) =>
                    normalizeString(
                        item?.hesabfa
                            ?.sourceAttributeId
                    ) ===
                    sourceAttributeId
            );

        if (variant) {
            return {
                variant,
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
        const variant =
            variants.find(
                (item) =>
                    Number(
                        item?.hesabfa?.itemId
                    ) === itemId
            );

        if (variant) {
            return {
                variant,
                matchedBy:
                    "itemId",
            };
        }
    }


    /*
    |--------------------------------------------------------------------------
    | 3. Hesabfa Code
    |--------------------------------------------------------------------------
    */

    if (code) {
        const variant =
            variants.find(
                (item) =>
                    normalizeString(
                        item?.hesabfa?.code
                    ) === code
            );

        if (variant) {
            return {
                variant,
                matchedBy:
                    "hesabfa.code",
            };
        }
    }


    /*
    |--------------------------------------------------------------------------
    | 4. ProductCode / SKU
    |--------------------------------------------------------------------------
    */

    if (productCode) {
        const variant =
            variants.find(
                (item) =>
                    normalizeString(
                        item?.hesabfa
                            ?.productCode
                    ) === productCode ||
                    normalizeString(
                        item?.sku
                    ) === productCode
            );

        if (variant) {
            return {
                variant,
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
        const variant =
            variants.find(
                (item) =>
                    normalizeString(
                        item?.hesabfa
                            ?.barcode
                    ) === barcode
            );

        if (variant) {
            return {
                variant,
                matchedBy:
                    "barcode",
            };
        }
    }


    /*
    |--------------------------------------------------------------------------
    | 6. SKU = Hesabfa Code
    |--------------------------------------------------------------------------
    */

    if (code) {
        const variant =
            variants.find(
                (item) =>
                    normalizeString(
                        item?.sku
                    ) === code
            );

        if (variant) {
            return {
                variant,
                matchedBy:
                    "sku",
            };
        }
    }


    return {
        variant: null,
        matchedBy: null,
    };
}


/*
|--------------------------------------------------------------------------
| Create Variant
|--------------------------------------------------------------------------
*/

function createVariantPayload({
    parent,
    item,
    stockIndex,
}) {
    const stock =
        stockIndex.get(
            item.code
        )?.quantity ?? 0;

    return {
        name:
            getVariantName(
                parent?.name,
                item.name
            ),

        sku:
            normalizeString(
                item.productCode
            ) ||
            normalizeString(
                item.code
            ) ||
            undefined,

        hesabfa:
            buildHesabfaData(item),

        price:
            hesabfaToSitePrice(
                item.sellPrice
            ),

        /*
        |--------------------------------------------------------------------------
        | تخفیف فعلی سایت را فعلاً حسابفا صفر نمی‌کند.
        |--------------------------------------------------------------------------
        */

        discountPercent: 0,

        partnerPrice: 0,

        partnerDiscountPercent: 0,

        stock:
            Math.max(
                0,
                normalizeNumber(stock)
            ),

        image: "",

        /*
        |--------------------------------------------------------------------------
        | فعلاً CategoryProperty variant نداریم.
        |--------------------------------------------------------------------------
        */

        options: {},

        isDefault: false,
    };
}


/*
|--------------------------------------------------------------------------
| Update Existing Variant
|--------------------------------------------------------------------------
*/

function updateExistingVariant({
    variant,
    item,
    stockIndex,
}) {
    const stock =
        stockIndex.get(
            item.code
        )?.quantity ?? 0;

    variant.price =
        hesabfaToSitePrice(
            item.sellPrice
        );

    variant.stock =
        Math.max(
            0,
            normalizeNumber(stock)
        );

    /*
    |--------------------------------------------------------------------------
    | اطلاعات سایت که حسابفا مالک آنها نیست:
    |
    | image
    | options
    | discountPercent
    | partnerPrice
    | partnerDiscountPercent
    |
    | دست نخورده می‌مانند.
    |--------------------------------------------------------------------------
    */

    variant.hesabfa =
        buildHesabfaData(item);

    /*
    |--------------------------------------------------------------------------
    | اگر SKU ندارد، از ProductCode پر می‌کنیم.
    |--------------------------------------------------------------------------
    */

    if (!variant.sku) {
        variant.sku =
            normalizeString(
                item.productCode
            ) ||
            normalizeString(
                item.code
            ) ||
            undefined;
    }

    return variant;
}


/*
|--------------------------------------------------------------------------
| Create New Product
|--------------------------------------------------------------------------
*/

async function createNewProduct({
    group,
    category,
    stockIndex,
    dryRun,
}) {
    const parent =
        group.parent;

    if (!parent) {
        throw new Error(
            "Hesabfa parent item is missing"
        );
    }

    const isVariable =
        group.type === "variable";


    /*
    |--------------------------------------------------------------------------
    | Product ساده
    |--------------------------------------------------------------------------
    */

    const simpleStock =
        stockIndex.get(
            parent.code
        )?.quantity ?? 0;


    /*
    |--------------------------------------------------------------------------
    | Variantها
    |--------------------------------------------------------------------------
    */

    const variants =
        isVariable
            ? group.variants.map(
                (item) =>
                    createVariantPayload({
                        parent,
                        item,
                        stockIndex,
                    })
            )
            : [];


    const payload = {
        title:
            parent.name,

        slug:
            buildProductSlug(
                group
            ),

        /*
        |--------------------------------------------------------------------------
        | SKU
        |--------------------------------------------------------------------------
        */

        sku:
            normalizeString(
                parent.productCode
            ) ||
            undefined,

        code:
            normalizeString(
                parent.code
            ),

        barcode:
            normalizeString(
                parent.barcode
            ),

        hesabfa:
            buildHesabfaData(
                parent
            ),

        price:
            hesabfaToSitePrice(
                parent.sellPrice
            ),

        /*
        |--------------------------------------------------------------------------
        | تخفیف سایت فعلاً دست حسابفا نیست.
        |--------------------------------------------------------------------------
        */

        discountPercent: 0,

        partnerPrice: 0,

        partnerDiscountPercent: 0,

        category:
            category._id,

        manufacturer:
            null,

        stock:
            isVariable
                ? 0
                : Math.max(
                    0,
                    normalizeNumber(
                        simpleStock
                    )
                ),

        /*
        |--------------------------------------------------------------------------
        | بسیار مهم:
        |
        | محصول واردشده مستقیم Published نمی‌شود.
        |--------------------------------------------------------------------------
        */

        publishStatus:
            "draft",

        /*
        |--------------------------------------------------------------------------
        | Active حسابفا را فعلاً فقط ثبت می‌کنیم.
        | بعداً سیاست archive را جدا می‌بندیم.
        |--------------------------------------------------------------------------
        */

        variants,

        attributes: {},

        tags: [],

        thumbnail:
            "/images/default-product.png",

        gallery: [],

        shortDescription:
            parent.description || "",

        longDescription: "",

        seo: {
            title: "",
            description: "",
            keywords: [],
        },
    };


    if (dryRun) {
        return {
            action: "create",

            sourceProductId:
                group.sourceProductId,

            type:
                group.type,

            title:
                parent.name,

            category: {
                id:
                    String(category._id),

                title:
                    category.title,
            },

            price:
                payload.price,

            stock:
                payload.stock,

            variants:
                variants.length,

            publishStatus:
                "draft",
        };
    }


    const product =
        new Product(payload);

    await product.save();


    return {
        action: "created",

        productId:
            String(product._id),

        sourceProductId:
            group.sourceProductId,

        type:
            group.type,

        title:
            product.title,

        variants:
            product.variants.length,

        publishStatus:
            product.publishStatus,
    };
}


/*
|--------------------------------------------------------------------------
| Update Existing Product
|--------------------------------------------------------------------------
*/

async function updateExistingProduct({
    product,
    group,
    category,
    stockIndex,
    dryRun,
    matchedBy,
}) {
    const parent =
        group.parent;

    const changes = [];
    /*
  |--------------------------------------------------------------------------
  | Repair legacy required fields
  |--------------------------------------------------------------------------
  |
  | اطلاعات محتوایی موجود سایت را overwrite نمی‌کنیم.
  | فقط اگر فیلد اجباری قدیمی خالی باشد از Hesabfa پر می‌شود.
  |
  */

    const targetTitle =
        normalizeString(parent.name);

    if (
        !normalizeString(product.title) &&
        targetTitle
    ) {
        changes.push({
            field: "title",
            from: product.title || "",
            to: targetTitle,
        });
    }

    if (!normalizeString(product.slug)) {
        const targetSlug =
            buildProductSlug(group);

        changes.push({
            field: "slug",
            from: product.slug || "",
            to: targetSlug,
        });
    }


    /*
    |--------------------------------------------------------------------------
    | Category
    |--------------------------------------------------------------------------
    |
    | چون دسته‌بندی را از حسابفا Sync می‌کنیم، Category مالک Hesabfa است.
    |
    */

    if (
        String(product.category) !==
        String(category._id)
    ) {
        changes.push({
            field: "category",

            from:
                String(
                    product.category
                ),

            to:
                String(
                    category._id
                ),
        });
    }


    /*
    |--------------------------------------------------------------------------
    | Parent Hesabfa metadata
    |--------------------------------------------------------------------------
    */

    const nextHesabfa =
        buildHesabfaData(
            parent
        );


    /*
    |--------------------------------------------------------------------------
    | محصول ساده
    |--------------------------------------------------------------------------
    */

    if (
        group.type === "simple"
    ) {
        const targetPrice =
            hesabfaToSitePrice(
                parent.sellPrice
            );

        const targetStock =
            Math.max(
                0,
                normalizeNumber(
                    stockIndex.get(
                        parent.code
                    )?.quantity ?? 0
                )
            );

        if (
            normalizeNumber(
                product.price
            ) !== targetPrice
        ) {
            changes.push({
                field: "price",

                from:
                    product.price ?? 0,

                to:
                    targetPrice,
            });
        }

        if (
            normalizeNumber(
                product.stock
            ) !== targetStock
        ) {
            changes.push({
                field: "stock",

                from:
                    product.stock ?? 0,

                to:
                    targetStock,
            });
        }
    }


    /*
    |--------------------------------------------------------------------------
    | Variable Product
    |--------------------------------------------------------------------------
    */

    const variantActions = [];

    if (
        group.type === "variable"
    ) {
        for (
            const hesabfaVariant
            of group.variants
        ) {
            const {
                variant,
                matchedBy:
                variantMatchedBy,
            } =
                findExistingVariant(
                    product,
                    hesabfaVariant
                );


            /*
            |--------------------------------------------------------------------------
            | Variant جدید
            |--------------------------------------------------------------------------
            */

            if (!variant) {
                const payload =
                    createVariantPayload({
                        parent,
                        item:
                            hesabfaVariant,
                        stockIndex,
                    });

                variantActions.push({
                    action:
                        "create",

                    name:
                        payload.name,

                    itemId:
                        hesabfaVariant.itemId,

                    sourceAttributeId:
                        hesabfaVariant
                            .sourceAttributeId,

                    price:
                        payload.price,

                    stock:
                        payload.stock,
                });

                if (!dryRun) {
                    product.variants.push(
                        payload
                    );
                }

                continue;
            }


            /*
            |--------------------------------------------------------------------------
            | Variant موجود
            |--------------------------------------------------------------------------
            */

            const targetPrice =
                hesabfaToSitePrice(
                    hesabfaVariant
                        .sellPrice
                );

            const targetStock =
                Math.max(
                    0,
                    normalizeNumber(
                        stockIndex.get(
                            hesabfaVariant.code
                        )?.quantity ?? 0
                    )
                );

            const variantChanged =
                normalizeNumber(
                    variant.price
                ) !== targetPrice ||
                normalizeNumber(
                    variant.stock
                ) !== targetStock ||
                normalizeString(
                    variant?.hesabfa
                        ?.sourceAttributeId
                ) !==
                normalizeString(
                    hesabfaVariant
                        .sourceAttributeId
                ) ||
                normalizeString(
                    variant?.hesabfa
                        ?.productCode
                ) !==
                normalizeString(
                    hesabfaVariant
                        .productCode
                );


            if (variantChanged) {
                variantActions.push({
                    action:
                        "update",

                    variantId:
                        String(
                            variant._id
                        ),

                    matchedBy:
                        variantMatchedBy,

                    sourceAttributeId:
                        hesabfaVariant
                            .sourceAttributeId,

                    price: {
                        from:
                            variant.price,

                        to:
                            targetPrice,
                    },

                    stock: {
                        from:
                            variant.stock,

                        to:
                            targetStock,
                    },
                });
            }


            if (!dryRun) {
                updateExistingVariant({
                    variant,
                    item:
                        hesabfaVariant,
                    stockIndex,
                });
            }
        }
    }


    if (
        variantActions.length
    ) {
        changes.push({
            field:
                "variants",

            actions:
                variantActions,
        });
    }


    /*
    |--------------------------------------------------------------------------
    | Hesabfa metadata
    |--------------------------------------------------------------------------
    */

    const metadataChanged =
        Number(
            product?.hesabfa?.itemId || 0
        ) !==
        Number(
            parent.itemId || 0
        ) ||

        normalizeString(
            product?.hesabfa?.code
        ) !==
        normalizeString(
            parent.code
        ) ||

        normalizeString(
            product?.hesabfa?.productCode
        ) !==
        normalizeString(
            parent.productCode
        ) ||

        normalizeString(
            product?.hesabfa?.barcode
        ) !==
        normalizeString(
            parent.barcode
        ) ||

        Number(
            product?.hesabfa?.nodeId || 0
        ) !==
        Number(
            parent.nodeId || 0
        ) ||

        normalizeString(
            product?.hesabfa?.nodeName
        ) !==
        normalizeString(
            parent.nodeName
        ) ||

        normalizeString(
            product?.hesabfa?.sourceProductId
        ) !==
        normalizeString(
            parent.sourceProductId
        ) ||

        normalizeString(
            product?.hesabfa?.sourceAttributeId
        ) !==
        normalizeString(
            parent.sourceAttributeId
        );


    if (metadataChanged) {
        changes.push({
            field:
                "hesabfa",
            action:
                "update-identifiers",
        });
    }


    /*
    |--------------------------------------------------------------------------
    | هیچ تغییری
    |--------------------------------------------------------------------------
    */

    if (
        changes.length === 0
    ) {
        if (!dryRun) {
            /*
            | فقط timestamp را برای Unchanged دست نمی‌زنیم
            | تا updatedAt بی‌دلیل تغییر نکند.
            */
        }

        return {
            action:
                "unchanged",

            productId:
                String(product._id),

            title:
                product.title,

            matchedBy,
        };
    }


    /*
    |--------------------------------------------------------------------------
    | Dry Run
    |--------------------------------------------------------------------------
    */

    if (dryRun) {
        return {
            action:
                "update",

            productId:
                String(product._id),

            sourceProductId:
                group.sourceProductId,

            title:
                product.title,

            matchedBy,

            changes,
        };
    }


    /*
    |--------------------------------------------------------------------------
    | Real Update
    |--------------------------------------------------------------------------
    */

    if (
        !normalizeString(product.title) &&
        targetTitle
    ) {
        product.title = targetTitle;
    }

    if (!normalizeString(product.slug)) {
        product.slug =
            buildProductSlug(group);
    }

    product.category =
        category._id;

    product.hesabfa =
        nextHesabfa;


    if (
        group.type === "simple"
    ) {
        product.price =
            hesabfaToSitePrice(
                parent.sellPrice
            );

        product.stock =
            Math.max(
                0,
                normalizeNumber(
                    stockIndex.get(
                        parent.code
                    )?.quantity ?? 0
                )
            );
    }


    /*
    |--------------------------------------------------------------------------
    | IMPORTANT
    |--------------------------------------------------------------------------
    |
    | save() استفاده می‌کنیم تا:
    |
    | isVariable
    | totalStock
    | status
    | priceRange
    | partnerPriceRange
    |
    | دوباره محاسبه شوند.
    |
    */

    await product.save();


    return {
        action:
            "updated",

        productId:
            String(product._id),

        sourceProductId:
            group.sourceProductId,

        title:
            product.title,

        matchedBy,

        changes:
            changes.length,
    };
}

/*
|--------------------------------------------------------------------------
| Sync Single Hesabfa Product Group
|--------------------------------------------------------------------------
|
| این تابع قلب اصلی Product Sync است.
|
| هیچ درخواست مستقیمی به Hesabfa نمی‌زند.
|
| ورودی می‌تواند از:
|
| 1. Snapshot
| 2. Full Sync
| 3. Manual Product Sync
| 4. Retry Engine
|
| بیاید.
|
*/

export async function syncHesabfaProductGroup({
    group,
    stocks = {},
    stockIndex: providedStockIndex = null,
    dryRun = true,
} = {}) {
    await connectToDB();

    if (
        !group ||
        typeof group !== "object"
    ) {
        throw new Error(
            "Hesabfa product group is required"
        );
    }


    /*
    |--------------------------------------------------------------------------
    | Stock Index
    |--------------------------------------------------------------------------
    |
    | اگر Full Sync باشد stockIndex آماده داریم.
    | اگر Snapshot باشد از stocks ساخته می‌شود.
    |
    */

    const stockIndex =
        providedStockIndex instanceof Map
            ? providedStockIndex
            : createSnapshotStockIndex(
                stocks
            );


    const parent =
        group.parent;


    /*
    |--------------------------------------------------------------------------
    | Parent
    |--------------------------------------------------------------------------
    */

    if (!parent) {
        return {
            action:
                "skipped",

            sourceProductId:
                group.sourceProductId,

            code:
                "PARENT_NOT_FOUND",

            message:
                "والد محصول در حسابفا پیدا نشد",
        };
    }


    /*
    |--------------------------------------------------------------------------
    | Category
    |--------------------------------------------------------------------------
    */

    const category =
        await findCategoryForItem(
            parent
        );


    if (!category) {
        return {
            action:
                "error",

            sourceProductId:
                group.sourceProductId,

            itemId:
                parent.itemId,

            title:
                parent.name,

            code:
                "CATEGORY_NOT_FOUND",

            nodeId:
                parent.nodeId,

            nodeName:
                parent.nodeName,

            nodeFamily:
                parent.nodeFamily,

            message:
                "دسته‌بندی متناظر پیدا نشد",
        };
    }


    /*
    |--------------------------------------------------------------------------
    | Existing Product
    |--------------------------------------------------------------------------
    */

    const {
        product:
        existingProduct,

        matchedBy,
    } =
        await findExistingProduct(
            group
        );


    /*
    |--------------------------------------------------------------------------
    | CREATE
    |--------------------------------------------------------------------------
    */

    if (!existingProduct) {
        return await createNewProduct({
            group,
            category,
            stockIndex,
            dryRun,
        });
    }


    /*
    |--------------------------------------------------------------------------
    | UPDATE / UNCHANGED
    |--------------------------------------------------------------------------
    */

    return await updateExistingProduct({
        product:
            existingProduct,

        group,

        category,

        stockIndex,

        dryRun,

        matchedBy,
    });
}
/*
|--------------------------------------------------------------------------
| Main Sync
|--------------------------------------------------------------------------
*/

export async function syncHesabfaProducts({
    dryRun = true,
    limit = 50,
    offset = 0,
} = {}) {
    await connectToDB();


    const safeLimit =
        Math.min(
            Math.max(
                Number(limit) || 50,
                1
            ),
            500
        );


    const safeOffset =
        Math.max(
            Number(offset) || 0,
            0
        );


    console.log(
        "[HESABFA_PRODUCT_SYNC] fetching items..."
    );


    const items =
        await getAllItems({
            batchSize: 100,
            delayMs: 350,
        });


    console.log(
        `[HESABFA_PRODUCT_SYNC] items=${items.length}`
    );


    console.log(
        "[HESABFA_PRODUCT_SYNC] fetching quantities..."
    );


    const quantities =
        await getItemQuantities([]);


    const stockList =
        Array.isArray(
            quantities
        )
            ? quantities
            : quantities?.List || [];


    const stockIndex =
        createStockIndex(
            stockList
        );


    const groups =
        groupHesabfaProducts(
            items
        );


    const selectedGroups =
        groups.slice(
            safeOffset,
            safeOffset +
            safeLimit
        );


    const report = {
        dryRun,

        totalItems:
            items.length,

        totalGroups:
            groups.length,

        offset:
            safeOffset,

        limit:
            safeLimit,

        selected:
            selectedGroups.length,

        nextOffset:
            safeOffset +
            selectedGroups.length,

        hasMore:
            safeOffset +
            selectedGroups.length <
            groups.length,

        stats: {
            create: 0,
            update: 0,
            unchanged: 0,
            skipped: 0,
            error: 0,
        },

        items: [],
    };


    for (
        const group
        of selectedGroups
    ) {
        try {
            const result =
                await syncHesabfaProductGroup({
                    group,

                    stockIndex,

                    dryRun,
                });


            /*
            |--------------------------------------------------------------------------
            | Stats
            |--------------------------------------------------------------------------
            */

            switch (
            result.action
            ) {
                case "create":
                case "created":
                    report.stats.create++;
                    break;

                case "update":
                case "updated":
                    report.stats.update++;
                    break;

                case "unchanged":
                    report.stats.unchanged++;
                    break;

                case "skipped":
                    report.stats.skipped++;
                    break;

                case "error":
                    report.stats.error++;
                    break;

                default: {
                    const unknownAction =
                        result?.action;

                    report.stats.error++;

                    result.action =
                        "error";

                    result.code =
                        "UNKNOWN_SYNC_RESULT";

                    result.message =
                        `Unknown sync result action: ${String(
                            unknownAction
                        )}`;

                    break;
                }
            }


            report.items.push(
                result
            );

        } catch (error) {
            report.stats.error++;


            report.items.push({
                action:
                    "error",

                sourceProductId:
                    group?.sourceProductId,

                title:
                    group?.parent?.name ||
                    "",

                code:
                    error?.code ||
                    "PRODUCT_SYNC_FAILED",

                message:
                    error?.message ||
                    "خطا در همگام‌سازی محصول",
            });
        }
    }


    return report;
}