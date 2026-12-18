import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectToDB from "@/configs/db";
import Product from "@/models/Product";
import Category from "@/models/Category";
import Manufacturer from "@/models/Manufacturer";
import CategoryProperty from "@/models/CategoryProperty";

function splitCsv(value) {
  return String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function splitCategoryPath(value) {
  return String(value || "")
    .split("/")
    .map((item) => item.trim())
    .filter(Boolean);
}

function normalizeAttributeValues(value) {
  if (value === undefined || value === null || value === "") return [];

  if (Array.isArray(value)) {
    return value.flatMap((item) => normalizeAttributeValues(item)).filter(Boolean);
  }

  if (typeof value === "object") return [];

  return [String(value)];
}
function getMapValue(source, key) {
  if (!source || !key) return undefined;

  if (typeof source.get === "function") {
    return source.get(key);
  }

  return source[key];
}

function getAttributeFiltersFromSearchParams(searchParams) {
  const attrs = {};

  for (const [key, rawValue] of searchParams.entries()) {
    const bracketMatch = key.match(/^attr\[(.+)\]$/);

    if (bracketMatch) {
      const attrKey = bracketMatch[1];
      const values = splitCsv(rawValue);

      if (values.length) {
        attrs[attrKey] = values;
      }

      continue;
    }

    if (key.startsWith("attr_")) {
      const attrKey = key.slice(5);
      const values = splitCsv(rawValue);

      if (values.length) {
        attrs[attrKey] = values;
      }
    }
  }

  return attrs;
}

function getVariantFiltersFromSearchParams(searchParams) {
  const variants = {};

  for (const [key, rawValue] of searchParams.entries()) {
    const bracketMatch = key.match(/^variant\[(.+)\]$/);

    if (bracketMatch) {
      const variantKey = bracketMatch[1];
      const values = splitCsv(rawValue);

      if (values.length) {
        variants[variantKey] = values;
      }

      continue;
    }

    if (key.startsWith("variant_")) {
      const variantKey = key.slice(8);
      const values = splitCsv(rawValue);

      if (values.length) {
        variants[variantKey] = values;
      }
    }
  }

  return variants;
}

function getAllDescendantCategoryIds(parentId, allCategories) {
  const ids = [];

  for (const category of allCategories) {
    if (!category.parent) continue;

    if (String(category.parent) === String(parentId)) {
      ids.push(category._id);
      ids.push(...getAllDescendantCategoryIds(category._id, allCategories));
    }
  }

  return ids;
}

function findCategoryByPath(slugs, allCategories) {
  if (!slugs.length) return null;

  let currentCategory = allCategories.find(
    (category) => category.slug === slugs[0] && !category.parent
  );

  if (!currentCategory) return null;

  for (let index = 1; index < slugs.length; index += 1) {
    const nextCategory = allCategories.find(
      (category) =>
        category.slug === slugs[index] &&
        String(category.parent || "") === String(currentCategory._id)
    );

    if (!nextCategory) return null;

    currentCategory = nextCategory;
  }

  return currentCategory;
}

function getCategoryAncestorsFromList(categoryId, allCategories) {
  const ids = [];
  let currentCategory = allCategories.find(
    (category) => String(category._id) === String(categoryId)
  );

  while (currentCategory) {
    ids.push(currentCategory._id);

    if (!currentCategory.parent) break;

    currentCategory = allCategories.find(
      (category) => String(category._id) === String(currentCategory.parent)
    );
  }

  return ids;
}

async function getAllowedCategoryProperties(currentCategoryId, allCategories) {
  if (!currentCategoryId) {
    return { attributes: [], variants: [] };
  }

  const allowedCategoryIds = getCategoryAncestorsFromList(
    currentCategoryId,
    allCategories
  );

  const properties = await CategoryProperty.find({
    category: { $in: allowedCategoryIds },
    isActive: true,
  })
    .sort({ sortOrder: 1, createdAt: 1 })
    .lean();

  return {
    attributes: properties.filter((item) => item.kind === "attribute"),
    variants: properties.filter((item) => item.kind === "variant"),
  };
}

async function resolveManufacturerIds(searchParams) {
  const manufacturerSlugs = [
    ...splitCsv(searchParams.get("manufacturers")),
    ...splitCsv(searchParams.get("manufacturer")),
  ];

  if (!manufacturerSlugs.length) return [];

  const uniqueValues = [...new Set(manufacturerSlugs)];
  const objectIds = uniqueValues.filter((value) =>
    mongoose.Types.ObjectId.isValid(value)
  );
  const slugs = uniqueValues.filter(
    (value) => !mongoose.Types.ObjectId.isValid(value)
  );

  const orConditions = [
    objectIds.length ? { _id: { $in: objectIds } } : null,
    slugs.length ? { slug: { $in: slugs } } : null,
  ].filter(Boolean);

  if (!orConditions.length) return [];

  const manufacturers = await Manufacturer.find({
    $or: orConditions,
  })
    .select("_id")
    .lean();

  return manufacturers.map((item) => item._id);
}

async function resolveCategoryContext({ categorySlug, categoryPath }) {
  const allCategories = await Category.find({ isActive: true })
    .select("_id title slug parent sortOrder")
    .sort({ sortOrder: 1, title: 1 })
    .lean();

  if (!categorySlug && !categoryPath.length) {
    return {
      allCategories,
      currentCategory: null,
      categoryIds: null,
      sidebarCategories: allCategories.filter((category) => !category.parent),
    };
  }

  let currentCategory = null;

  if (categoryPath.length) {
    currentCategory = findCategoryByPath(categoryPath, allCategories);
  }

  if (!currentCategory && categorySlug) {
    currentCategory = allCategories.find(
      (category) => category.slug === categorySlug
    );
  }

  if (!currentCategory) {
    return {
      allCategories,
      currentCategory: null,
      categoryIds: null,
      sidebarCategories: [],
    };
  }

  const categoryIds = [
    currentCategory._id,
    ...getAllDescendantCategoryIds(currentCategory._id, allCategories),
  ];

const childCategories = allCategories.filter(
  (category) => String(category.parent || "") === String(currentCategory._id)
);

const sidebarCategories = childCategories.length
  ? childCategories
  : allCategories.filter((category) => {
      if (!currentCategory.parent) {
        return !category.parent;
      }

      return String(category.parent || "") === String(currentCategory.parent);
    });


  return {
    allCategories,
    currentCategory,
    categoryIds,
    sidebarCategories,
  };
}

async function buildBaseFilter({
  searchParams,
  isPartner = false,
  categoryIds = null,
  ignoredAttrKey = null,
  ignoredVariantKey = null,
  ignoredManufacturers = false,
}) {
  const filter = { publishStatus: "published" };

  if (categoryIds?.length) {
    filter.category = { $in: categoryIds };
  }

  if (!ignoredManufacturers) {
    const manufacturerIds = await resolveManufacturerIds(searchParams);
    const manufacturerRequested =
      searchParams.has("manufacturers") || searchParams.has("manufacturer");

    if (manufacturerRequested && !manufacturerIds.length) {
      return null;
    }

    if (manufacturerIds.length) {
      filter.manufacturer = { $in: manufacturerIds };
    }
  }

  const selectedAttrs = getAttributeFiltersFromSearchParams(searchParams);

  for (const [attrKey, values] of Object.entries(selectedAttrs)) {
    if (attrKey === ignoredAttrKey) continue;

    filter[`attributes.${attrKey}`] = { $in: values };
  }

  const selectedVariants = getVariantFiltersFromSearchParams(searchParams);

  for (const [variantKey, values] of Object.entries(selectedVariants)) {
    if (variantKey === ignoredVariantKey) continue;

    filter[`variants.options.${variantKey}`] = { $in: values };
  }

  if (searchParams.get("inStock") === "true") {
    filter.totalStock = { $gt: 0 };
  }

  if (searchParams.get("hasDiscount") === "true") {
    filter.$and = [
      ...(filter.$and || []),
      {
        $or: [
          { discountPercent: { $gt: 0 } },
          { partnerDiscountPercent: { $gt: 0 } },
          { "variants.discountPercent": { $gt: 0 } },
          { "variants.partnerDiscountPercent": { $gt: 0 } },
        ],
      },
    ];
  }

  const minPriceRaw = searchParams.get("minPrice");
  const maxPriceRaw = searchParams.get("maxPrice");
  const hasMin = minPriceRaw !== null && minPriceRaw !== "";
  const hasMax = maxPriceRaw !== null && maxPriceRaw !== "";
  const minPrice = hasMin ? Number(minPriceRaw) : null;
  const maxPrice = hasMax ? Number(maxPriceRaw) : null;

  if ((hasMin && !Number.isNaN(minPrice)) || (hasMax && !Number.isNaN(maxPrice))) {
    const min = Number.isNaN(minPrice) || minPrice === null ? 0 : minPrice;
    const max =
      Number.isNaN(maxPrice) || maxPrice === null
        ? Number.MAX_SAFE_INTEGER
        : maxPrice;

    const publicRangeClause = {
      "priceRange.min": { $lte: max },
      "priceRange.max": { $gte: min },
    };

    const partnerRangeClause = {
      $or: [
        {
          "partnerPriceRange.min": { $lte: max },
          "partnerPriceRange.max": { $gte: min },
        },
        {
          $and: [
            {
              $or: [
                { "partnerPriceRange.min": { $exists: false } },
                { "partnerPriceRange.max": { $exists: false } },
                { "partnerPriceRange.min": null },
                { "partnerPriceRange.max": null },
              ],
            },
            publicRangeClause,
          ],
        },
      ],
    };

    filter.$and = [
      ...(filter.$and || []),
      isPartner ? partnerRangeClause : publicRangeClause,
    ];
  }

  return filter;
}

function mapSidebarCategories(categories) {
  return categories.map((item) => ({
    _id: item._id,
    title: item.title,
    slug: item.slug,
    parent: item.parent,
    sortOrder: item.sortOrder ?? 0,
  }));
}


function emptyFilters(sidebarCategories = []) {
  return {
    categories: mapSidebarCategories(sidebarCategories),
    manufacturers: [],
    attributes: [],
    variants: [],
    price: { min: 0, max: 0 },
  };
}

export async function GET(request) {
  try {
    await connectToDB();

    const { searchParams } = new URL(request.url);

    const categoryPath = splitCategoryPath(searchParams.get("categoryPath"));
    const categorySlug =
      searchParams.get("category") || categoryPath[categoryPath.length - 1] || "";

    const { categoryIds, sidebarCategories, currentCategory, allCategories } =
      await resolveCategoryContext({
        categorySlug,
        categoryPath,
      });

    if ((categorySlug || categoryPath.length) && !categoryIds) {
      return NextResponse.json({
        success: true,
        filters: emptyFilters([]),
      });
    }

    const allowedProperties = await getAllowedCategoryProperties(
      currentCategory?._id,
      allCategories
    );

    const baseFilter = await buildBaseFilter({
      searchParams,
      categoryIds,
    });

    if (!baseFilter) {
      return NextResponse.json({
        success: true,
        filters: emptyFilters(sidebarCategories),
      });
    }

    const selectedAttrs = getAttributeFiltersFromSearchParams(searchParams);
    const selectedVariants = getVariantFiltersFromSearchParams(searchParams);

    const manufacturerFilter = await buildBaseFilter({
      searchParams,
      categoryIds,
      ignoredManufacturers: true,
    });

    const priceAndAttributeProductsPromise = Product.find(baseFilter)
      .select("attributes priceRange")
      .lean();

    const manufacturerProductsPromise = Product.find(
      manufacturerFilter || { _id: null }
    )
      .select("manufacturer")
      .populate("manufacturer", "title slug")
      .lean();

    const [products, manufacturerProducts] = await Promise.all([
      priceAndAttributeProductsPromise,
      manufacturerProductsPromise,
    ]);

    const manufacturerMap = new Map();

    for (const product of manufacturerProducts) {
      if (!product.manufacturer?._id) continue;

      const key = String(product.manufacturer._id);

      manufacturerMap.set(key, {
        _id: product.manufacturer._id,
        title: product.manufacturer.title,
        slug: product.manufacturer.slug,
      });
    }

    let min = null;
    let max = null;

    for (const product of products) {
      if (typeof product.priceRange?.min === "number") {
        min =
          min === null
            ? product.priceRange.min
            : Math.min(min, product.priceRange.min);
      }

      if (typeof product.priceRange?.max === "number") {
        max =
          max === null
            ? product.priceRange.max
            : Math.max(max, product.priceRange.max);
      }
    }

    const attributes = [];

    for (const property of allowedProperties.attributes) {
      const attrKey = property.slug; // مثلا 'spedd'

      const attrFilter = await buildBaseFilter({
        searchParams,
        categoryIds,
        ignoredAttrKey: attrKey,
      });

      if (!attrFilter) continue;

      const attrProducts = await Product.find(attrFilter)
        .select(`attributes.${attrKey}`)
        .lean();

      const valueMap = new Map();
      
     for (const option of property.options || []) {
       const value = String(option);
       valueMap.set(value, {
        label: value,
         value,
         count: 0,
       });
     }

      // ابتدا تمام گزینه‌های تعریف شده در ویژگی را با کانت ۰ اضافه می‌کنیم
      if (property.options && property.options.length > 0) {
        for (const opt of property.options) {
          valueMap.set(String(opt), {
            label: String(opt),
            value: String(opt),
            selected: selectedAttrs[attrKey]?.includes(String(opt)) || false,
            count: 0,
          });
        }
      }

      // حالا محصولات واقعی را می شماریم
      for (const product of attrProducts) {
        // استفاده از getMapValue برای اطمینان از خواندن درست از دیتابیس
        const rawValue = getMapValue(product.attributes, attrKey);
        const values = normalizeAttributeValues(rawValue);

        for (const value of values) {
          if (valueMap.has(value)) {
            valueMap.get(value).count += 1;
          } else {
            // اگر مقداری در محصول بود که در آپشن‌ها تعریف نشده بود
            valueMap.set(value, {
              label: value,
              value,
              selected: selectedAttrs[attrKey]?.includes(value) || false,
              count: 1,
            });
          }
        }
      }

      const values = Array.from(valueMap.values()).sort((a, b) =>
        a.label.localeCompare(b.label, "fa", { numeric: true })
      );

      if (values.length > 0) {
        attributes.push({
          key: property.slug,
          slug: property.slug,
          title: property.name,
          name: property.name,
          values,
        });
      }
    }


    const variants = [];

    for (const property of allowedProperties.variants) {
      const variantKey = property.slug;

      const variantFilter = await buildBaseFilter({
        searchParams,
        categoryIds,
        ignoredVariantKey: variantKey,
      });

      if (!variantFilter) continue;

      const variantProducts = await Product.find(variantFilter)
        .select("variants.options")
        .lean();

      const valueMap = new Map();

      for (const product of variantProducts) {
        for (const variant of product.variants || []) {
          const rawValue = getMapValue(variant?.options, variantKey);

          if (rawValue === undefined || rawValue === null || rawValue === "") {
            continue;
          }

          const values = Array.isArray(rawValue) ? rawValue : [rawValue];

          for (const item of values) {
            const value = String(item);

            valueMap.set(value, {
              label: value,
              value,
              selected: selectedVariants[variantKey]?.includes(value) || false,
              count: (valueMap.get(value)?.count || 0) + 1,
            });
          }
        }

      }

      const values = Array.from(valueMap.values()).sort((a, b) =>
        a.label.localeCompare(b.label, "fa")
      );

      if (!values.length && !selectedVariants[variantKey]?.length) continue;

      variants.push({
        key: property.slug,
        slug: property.slug,
        title: property.name,
        name: property.name,
        values,
      });
    }

    return NextResponse.json({
      success: true,
      filters: {
        categories: mapSidebarCategories(sidebarCategories),
        manufacturers: Array.from(manufacturerMap.values()).sort((a, b) =>
          a.title.localeCompare(b.title, "fa")
        ),
        attributes: attributes.sort((a, b) =>
          a.title.localeCompare(b.title, "fa")
        ),
        variants: variants.sort((a, b) =>
          a.title.localeCompare(b.title, "fa")
        ),
        price: {
          min: min || 0,
          max: max || 0,
        },
      },
    });
  } catch (error) {
    console.error("GET /api/products/filters error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "خطا در دریافت فیلترها",
        error: error.message,
      },
      { status: 500 }
    );
  }
}
