import { NextResponse } from "next/server";
import mongoose from "mongoose";

import connectToDB from "@/configs/db";
import Product from "@/models/Product";
import Category from "@/models/Category";
import Manufacturer from "@/models/Manufacturer";
import CategoryProperty from "@/models/CategoryProperty";
import { authAdmin } from "@/utils/auth-server";

void Category;
void Manufacturer;
void CategoryProperty;

export const dynamic = "force-dynamic";

const ALLOWED_PRODUCT_FIELDS = [
  "price",
  "discountPercent",
  "partnerPrice",
  "partnerDiscountPercent",
  "stock",
];

const ALLOWED_VARIANT_FIELDS = [
  "price",
  "discountPercent",
  "partnerPrice",
  "partnerDiscountPercent",
  "stock",
];

function isPlainObject(value) {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function hasOwn(obj, key) {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

function getProductId(item) {
  return String(item?._id || item?.id || item?.productId || "").trim();
}

function getVariantId(item) {
  return String(item?._id || item?.id || item?.variantId || "").trim();
}

function normalizeIncomingItems(body) {
  if (Array.isArray(body)) return body;
  if (Array.isArray(body?.items)) return body.items;
  if (Array.isArray(body?.products)) return body.products;
  if (Array.isArray(body?.changes)) return body.changes;
  if (Array.isArray(body?.data)) return body.data;

  return null;
}

function normalizeVariantItems(item) {
  if (Array.isArray(item?.variants)) return item.variants;
  if (Array.isArray(item?.variantUpdates)) return item.variantUpdates;
  if (Array.isArray(item?.changes?.variants)) return item.changes.variants;
  if (Array.isArray(item?.changes?.variantUpdates)) {
    return item.changes.variantUpdates;
  }

  return [];
}

function normalizeNumber(value) {
  if (value === "" || value === null || value === undefined) return 0;

  const number = Number(value);

  if (!Number.isFinite(number)) return null;

  return number;
}

function validatePrice(value, label) {
  const number = normalizeNumber(value);

  if (number === null) {
    return {
      ok: false,
      message: `${label} باید عدد معتبر باشد`,
    };
  }

  if (number < 0) {
    return {
      ok: false,
      message: `${label} نمی‌تواند منفی باشد`,
    };
  }

  return {
    ok: true,
    value: number,
  };
}

function validatePercent(value, label) {
  const number = normalizeNumber(value);

  if (number === null) {
    return {
      ok: false,
      message: `${label} باید عدد معتبر باشد`,
    };
  }

  if (number < 0 || number > 99) {
    return {
      ok: false,
      message: `${label} باید بین ۰ تا ۹۹ باشد`,
    };
  }

  return {
    ok: true,
    value: number,
  };
}

function validateStock(value) {
  const number = normalizeNumber(value);

  if (number === null) {
    return {
      ok: false,
      message: "موجودی باید عدد معتبر باشد",
    };
  }

  if (number < 0) {
    return {
      ok: false,
      message: "موجودی نمی‌تواند منفی باشد",
    };
  }

  return {
    ok: true,
    value: Math.floor(number),
  };
}

function validateField(field, value) {
  if (field === "price") {
    return validatePrice(value, "قیمت");
  }

  if (field === "partnerPrice") {
    return validatePrice(value, "قیمت همکار");
  }

  if (field === "discountPercent") {
    return validatePercent(value, "درصد تخفیف");
  }

  if (field === "partnerDiscountPercent") {
    return validatePercent(value, "درصد تخفیف همکار");
  }

  if (field === "stock") {
    return validateStock(value);
  }

  return {
    ok: false,
    message: "فیلد نامعتبر است",
  };
}

function applyAllowedFields(target, source, allowedFields) {
  const changedFields = [];

  for (const field of allowedFields) {
    if (!hasOwn(source, field)) continue;

    const result = validateField(field, source[field]);

    if (!result.ok) {
      return {
        ok: false,
        message: result.message,
        changedFields,
      };
    }

    target[field] = result.value;
    changedFields.push(field);
  }

  return {
    ok: true,
    changedFields,
  };
}

function normalizeRef(ref) {
  if (!ref) return null;

  const id = ref._id || ref;

  return {
    _id: String(id || ""),
    id: String(id || ""),
    title: ref.title || ref.name || "",
    name: ref.name || ref.title || "",
    slug: ref.slug || "",
  };
}

function serializeVariant(variant) {
  return {
    _id: String(variant._id || ""),
    id: String(variant._id || ""),
    name: variant.name || "",
    sku: variant.sku || "",
    price: Number(variant.price || 0),
    discountPercent: Number(variant.discountPercent || 0),
    partnerPrice: Number(variant.partnerPrice || 0),
    partnerDiscountPercent: Number(variant.partnerDiscountPercent || 0),
    stock: Number(variant.stock || 0),
    image: variant.image || "",
    options: variant.options || {},
    isDefault: Boolean(variant.isDefault),

    finalPrice: Number(variant.finalPrice || 0),
    hasDiscount: Boolean(variant.hasDiscount),
    partnerFinalPrice: Number(variant.partnerFinalPrice || 0),
    hasPartnerPrice: Boolean(variant.hasPartnerPrice),
    hasPartnerDiscount: Boolean(variant.hasPartnerDiscount),
  };
}

function serializeProduct(product) {
  const plain = product.toObject
    ? product.toObject({ virtuals: true })
    : product;

  const variants = Array.isArray(plain.variants)
    ? plain.variants.map(serializeVariant)
    : [];

  const category = normalizeRef(plain.category);
  const manufacturer = normalizeRef(plain.manufacturer);

  return {
    _id: String(plain._id || ""),
    id: String(plain._id || ""),
    title: plain.title || "",
    name: plain.title || "",
    slug: plain.slug || "",
    sku: plain.sku || "",

    price: Number(plain.price || 0),
    discountPercent: Number(plain.discountPercent || 0),
    finalPrice: Number(plain.finalPrice || 0),
    hasDiscount: Boolean(plain.hasDiscount),

    partnerPrice: Number(plain.partnerPrice || 0),
    partnerDiscountPercent: Number(plain.partnerDiscountPercent || 0),
    partnerFinalPrice: Number(plain.partnerFinalPrice || 0),
    hasPartnerPrice: Boolean(plain.hasPartnerPrice),
    hasPartnerDiscount: Boolean(plain.hasPartnerDiscount),

    stock: Number(plain.stock || 0),
    totalStock: Number(plain.totalStock || 0),
    totalSold: Number(plain.totalSold || 0),

    status: plain.status || "out_of_stock",
    publishStatus: plain.publishStatus || "draft",
    condition: plain.condition || "new",

    isVariable: Boolean(plain.isVariable),
    variants,

    priceRange: {
      min: Number(plain.priceRange?.min || 0),
      max: Number(plain.priceRange?.max || 0),
    },

    partnerPriceRange: {
      min: Number(plain.partnerPriceRange?.min || 0),
      max: Number(plain.partnerPriceRange?.max || 0),
    },

    category,
    manufacturer,
    brand: manufacturer,

    thumbnail: plain.thumbnail || "/images/default-product.png",
    gallery: Array.isArray(plain.gallery) ? plain.gallery : [],
    badges: Array.isArray(plain.badges) ? plain.badges : [],
    tags: Array.isArray(plain.tags) ? plain.tags : [],

    rating: {
      average: Number(plain.rating?.average || 0),
      count: Number(plain.rating?.count || 0),
    },

    shortDescription: plain.shortDescription || "",
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
  };
}

export async function POST(request) {
  try {
    const admin = await authAdmin();

    if (!admin) {
      return NextResponse.json(
        {
          success: false,
          message: "دسترسی غیرمجاز است",
        },
        { status: 401 }
      );
    }

    await connectToDB();

    let body;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          message: "بدنه درخواست معتبر نیست",
        },
        { status: 400 }
      );
    }

    const items = normalizeIncomingItems(body);

    if (!Array.isArray(items)) {
      return NextResponse.json(
        {
          success: false,
          message: "آرایه items ارسال نشده یا معتبر نیست",
        },
        { status: 400 }
      );
    }

    if (items.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "هیچ موردی برای ذخیره ارسال نشده است",
        },
        { status: 400 }
      );
    }

    if (items.length > 300) {
      return NextResponse.json(
        {
          success: false,
          message: "حداکثر ۳۰۰ محصول در هر درخواست قابل پردازش است",
        },
        { status: 413 }
      );
    }

    const results = [];
    const errors = [];
    let updatedCount = 0;
    let skippedCount = 0;

    for (const item of items) {
      if (!isPlainObject(item)) {
        errors.push({
          id: null,
          message: "ساختار آیتم ارسالی معتبر نیست",
        });
        skippedCount += 1;
        continue;
      }

      const productId = getProductId(item);

      if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
        errors.push({
          id: productId || null,
          message: "شناسه محصول معتبر نیست",
        });
        skippedCount += 1;
        continue;
      }

      const product = await Product.findById(productId)
        .populate({
          path: "category",
          select: "title name slug parent isActive allowProducts",
        })
        .populate({
          path: "manufacturer",
          select: "title name slug logo isActive",
        });

      if (!product) {
        errors.push({
          id: productId,
          message: "محصول پیدا نشد",
        });
        skippedCount += 1;
        continue;
      }

      const mergedProductChanges = isPlainObject(item?.changes)
        ? { ...item, ...item.changes }
        : item;

      let productChanged = false;
      const changedFields = [];

      const productFieldResult = applyAllowedFields(
        product,
        mergedProductChanges,
        ALLOWED_PRODUCT_FIELDS
      );

      if (!productFieldResult.ok) {
        errors.push({
          id: productId,
          title: product.title,
          message: productFieldResult.message,
        });
        skippedCount += 1;
        continue;
      }

      if (productFieldResult.changedFields.length > 0) {
        productChanged = true;
        changedFields.push(...productFieldResult.changedFields);
      }

      const variantItems = normalizeVariantItems(item);

      if (variantItems.length > 0) {
        if (!Array.isArray(product.variants) || product.variants.length === 0) {
          errors.push({
            id: productId,
            title: product.title,
            message: "برای این محصول هیچ variantای وجود ندارد",
          });
          skippedCount += 1;
          continue;
        }

        const variantSnapshots = product.variants.map((variant) => ({
          id: String(variant._id),
          price: variant.price,
          discountPercent: variant.discountPercent,
          partnerPrice: variant.partnerPrice,
          partnerDiscountPercent: variant.partnerDiscountPercent,
          stock: variant.stock,
        }));

        let variantError = null;

        for (const variantItem of variantItems) {
          if (!isPlainObject(variantItem)) {
            variantError = "ساختار variant معتبر نیست";
            break;
          }

          const variantId = getVariantId(variantItem);

          if (!variantId || !mongoose.Types.ObjectId.isValid(variantId)) {
            variantError = "شناسه variant معتبر نیست";
            break;
          }

          const variant = product.variants.id(variantId);

          if (!variant) {
            variantError = `variant با شناسه ${variantId} پیدا نشد`;
            break;
          }

          const mergedVariantChanges = isPlainObject(variantItem?.changes)
            ? { ...variantItem, ...variantItem.changes }
            : variantItem;

          const variantFieldResult = applyAllowedFields(
            variant,
            mergedVariantChanges,
            ALLOWED_VARIANT_FIELDS
          );

          if (!variantFieldResult.ok) {
            variantError = variantFieldResult.message;
            break;
          }

          if (variantFieldResult.changedFields.length > 0) {
            productChanged = true;

            for (const field of variantFieldResult.changedFields) {
              changedFields.push(`variants.${variantId}.${field}`);
            }
          }
        }

        if (variantError) {
          for (const snapshot of variantSnapshots) {
            const variant = product.variants.id(snapshot.id);
            if (!variant) continue;

            variant.price = snapshot.price;
            variant.discountPercent = snapshot.discountPercent;
            variant.partnerPrice = snapshot.partnerPrice;
            variant.partnerDiscountPercent = snapshot.partnerDiscountPercent;
            variant.stock = snapshot.stock;
          }

          errors.push({
            id: productId,
            title: product.title,
            message: variantError,
          });
          skippedCount += 1;
          continue;
        }

        product.markModified("variants");
      }

      if (!productChanged) {
        results.push({
          id: String(product._id),
          title: product.title,
          updated: false,
          message: "تغییری برای ذخیره وجود نداشت",
          product: serializeProduct(product),
        });

        skippedCount += 1;
        continue;
      }

      try {
        await product.save();

        updatedCount += 1;

        results.push({
          id: String(product._id),
          title: product.title,
          updated: true,
          changedFields,
          product: serializeProduct(product),
        });
      } catch (saveError) {
        errors.push({
          id: productId,
          title: product.title,
          message: saveError?.message || "خطا در ذخیره محصول",
        });
        skippedCount += 1;
      }
    }

    const success = updatedCount > 0 || errors.length === 0;

    return NextResponse.json(
      {
        success,
        message:
          errors.length > 0
            ? updatedCount > 0
              ? "بخشی از تغییرات ذخیره شد"
              : "ذخیره تغییرات انجام نشد"
            : "تمام تغییرات با موفقیت ذخیره شد",

        data: {
          updatedCount,
          skippedCount,
          errorCount: errors.length,
          results,
          errors,
        },

        updatedCount,
        skippedCount,
        errorCount: errors.length,
        results,
        errors,
      },
      {
        status: success ? 200 : 400,
      }
    );
  } catch (error) {
    console.error("POST /api/admin/products/bulk-price/save error:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          process.env.NODE_ENV === "development"
            ? error.message
            : "خطای سرور هنگام ذخیره تغییرات",
      },
      { status: 500 }
    );
  }
}
