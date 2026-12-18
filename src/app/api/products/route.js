import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectToDB from "@/configs/db";
import Product from "@/models/Product";
import Category from "@/models/Category";
import Manufacturer from "@/models/Manufacturer";
import { authUser } from "@/utils/auth-server";
import { getProductPricing } from "@/utils/productPricing";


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

async function resolveCategoryContext({ categorySlug, categoryPath }) {
  const allCategories = await Category.find({ isActive: true })
    .select("_id title slug parent sortOrder")
    .sort({ sortOrder: 1, title: 1 })
    .lean();

  if (!categorySlug && !categoryPath.length) {
    return {
      currentCategory: null,
      categoryIds: null,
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
      currentCategory: null,
      categoryIds: [],
    };
  }

  const categoryIds = [
    currentCategory._id,
    ...getAllDescendantCategoryIds(currentCategory._id, allCategories),
  ];

  return {
    currentCategory,
    categoryIds,
  };
}

async function resolveManufacturerIds(searchParams) {
  const manufacturerValues = [
    ...splitCsv(searchParams.get("manufacturers")),
    ...splitCsv(searchParams.get("manufacturer")),
  ];

  if (!manufacturerValues.length) return [];

  const uniqueValues = [...new Set(manufacturerValues)];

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

function getSortQuery(sort) {
  if (sort === "cheapest") {
    return { "priceRange.min": 1, createdAt: -1 };
  }

  if (sort === "expensive") {
    return { "priceRange.min": -1, createdAt: -1 };
  }

  if (sort === "popular") {
    return { totalSales: -1, createdAt: -1 };
  }

  return { createdAt: -1 };
}

async function buildProductQuery({ searchParams, categoryIds }) {
  const query = { publishStatus: "published" };

  const search = searchParams.get("q");

  if (search) {
    query.$or = [
      { title: { $regex: search, $options: "i" } },
      { sku: { $regex: search, $options: "i" } },
    ];
  }

  if (categoryIds?.length) {
    query.category = { $in: categoryIds };
  }

  const manufacturerRequested =
    searchParams.has("manufacturer") || searchParams.has("manufacturers");

  if (manufacturerRequested) {
    const manufacturerIds = await resolveManufacturerIds(searchParams);

    if (!manufacturerIds.length) {
      return null;
    }

    query.manufacturer = { $in: manufacturerIds };
  }

  const selectedAttrs = getAttributeFiltersFromSearchParams(searchParams);

  for (const [attrKey, values] of Object.entries(selectedAttrs)) {
    query[`attributes.${attrKey}`] = { $in: values };
  }

  const selectedVariants = getVariantFiltersFromSearchParams(searchParams);

  for (const [variantKey, values] of Object.entries(selectedVariants)) {
    query[`variants.options.${variantKey}`] = { $in: values };
  }

  if (searchParams.get("inStock") === "true") {
    query.totalStock = { $gt: 0 };
  }

  if (searchParams.get("hasDiscount") === "true") {
    query.$and = [
      ...(query.$and || []),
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

    query.$and = [
      ...(query.$and || []),
      {
        "priceRange.min": { $lte: max },
        "priceRange.max": { $gte: min },
      },
    ];
  }

  return query;
}
function serializeProducts(products, user) {
  const serialized = products.map((product) => {
    const pricing = getProductPricing(product, null, user);

    return {
      ...product,
      _id: product?._id ? String(product._id) : null,
      category: product?.category?._id
        ? String(product.category._id)
        : product?.category
          ? String(product.category)
          : null,
      manufacturer: product?.manufacturer?._id
        ? String(product.manufacturer._id)
        : product?.manufacturer
          ? String(product.manufacturer)
          : null,
      pricing,
      variants: Array.isArray(product?.variants)
        ? product.variants.map((variant) => ({
            ...variant,
            _id: variant?._id ? String(variant._id) : null,
            pricing: getProductPricing(product, variant, user),
          }))
        : [],
    };
  });

  return JSON.parse(JSON.stringify(serialized));
}


export async function GET(request) {
  try {
    await connectToDB();
    const user = await authUser().catch(() => null);


    const { searchParams } = new URL(request.url);

    const page = Math.max(1, parseInt(searchParams.get("page"), 10) || 1);

    const limit = Math.max(
      1,
      Math.min(100, parseInt(searchParams.get("limit"), 10) || 12)
    );

    const sort = searchParams.get("sort") || "newest";

    const categoryPath = splitCategoryPath(searchParams.get("categoryPath"));

    const categorySlug =
      searchParams.get("category") || categoryPath[categoryPath.length - 1] || "";

    const { categoryIds } = await resolveCategoryContext({
      categorySlug,
      categoryPath,
    });

    if ((categorySlug || categoryPath.length) && !categoryIds?.length) {
      return NextResponse.json({
        success: true,
        data: [],
        pagination: {
          total: 0,
          page,
          limit,
          totalPages: 0,
        },
      });
    }

    const query = await buildProductQuery({
      searchParams,
      categoryIds,
    });

    if (!query) {
      return NextResponse.json({
        success: true,
        data: [],
        pagination: {
          total: 0,
          page,
          limit,
          totalPages: 0,
        },
      });
    }

    const skip = (page - 1) * limit;
    const sortQuery = getSortQuery(sort);

    const [products, total] = await Promise.all([
      Product.find(query)
        .select(
          "title slug sku price priceRange discountPercent partnerDiscountPercent thumbnail images stock totalStock isVariable variants ratings manufacturer category createdAt"
        )
        .populate("manufacturer", "title slug")
        .populate("category", "title slug parent")
        .sort(sortQuery)
        .skip(skip)
        .limit(limit)
        .lean(),

      Product.countDocuments(query),
    ]);

const safeProducts = serializeProducts(products, user);

return NextResponse.json({
  success: true,
  data: safeProducts,
  pagination: {
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  },
});

  } catch (error) {
    console.error("GET /api/products error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "خطا در دریافت محصولات",
        error: error.message,
      },
      { status: 500 }
    );
  }
}
