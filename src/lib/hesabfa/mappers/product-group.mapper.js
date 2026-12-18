import {
    normalizeHesabfaItem,
} from "./item.mapper";

export function groupHesabfaProducts(items = []) {
    const normalizedItems = items
        .map(normalizeHesabfaItem)
        .filter((item) => item.itemType === 0);

    const groups = new Map();

    const standalone = [];

    for (const item of normalizedItems) {
        if (!item.sourceProductId) {
            standalone.push({
                type: "simple",
                parent: item,
                variants: [],
            });

            continue;
        }

        if (!groups.has(item.sourceProductId)) {
            groups.set(item.sourceProductId, {
                sourceProductId: item.sourceProductId,
                parent: null,
                variants: [],
            });
        }

        const group = groups.get(
            item.sourceProductId
        );

        if (item.isParent) {
            group.parent = item;
        } else if (item.isVariant) {
            group.variants.push(item);
        }
    }

    const groupedProducts = [];

    for (const group of groups.values()) {

        /*
        |--------------------------------------------------------------------------
        | حالت 1:
        | محصول Variant دارد ولی Parent ندارد
        |--------------------------------------------------------------------------
        */

        if (group.variants.length > 0) {


            /*
            |--------------------------------------------------------------------------
            | بعضی کالاهای حسابفا Parent ندارند
            | ولی در واقع Simple هستند
            |
            | مثال:
            | sourceProductId = 36434
            | فقط یک آیتم با sourceAttributeId = 0
            |--------------------------------------------------------------------------
            */

            const fakeParent =
                group.variants.length === 1 &&
                !group.variants[0].sourceAttributeId;


            if (fakeParent) {

                groupedProducts.push({
                    type: "simple",

                    parent: group.variants[0],

                    variants: [],

                    sourceProductId:
                        group.sourceProductId,
                });

                continue;
            }


            /*
            |--------------------------------------------------------------------------
            | Variable واقعی بدون Parent
            |--------------------------------------------------------------------------
            */

            if (!group.parent) {

                group.parent = {

                    ...group.variants[0],

                    itemId: null,

                    sourceAttributeId: null,

                    isVariant: false,

                    isParent: true,

                    name:
                        group.variants[0].name
                            .split(" - رنگ:")[0]
                            .trim(),
                };
            }


            groupedProducts.push({

                type: "variable",

                ...group,

            });


        } else if (group.parent) {


            /*
            |--------------------------------------------------------------------------
            | Simple با Parent واقعی
            |--------------------------------------------------------------------------
            */

            groupedProducts.push({

                type: "simple",

                parent: group.parent,

                variants: [],

                sourceProductId:
                    group.sourceProductId,

            });

        }
    }

    return [
        ...groupedProducts,
        ...standalone,
    ];
}