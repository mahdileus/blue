import { NextResponse } from "next/server";

import connectToDB from "@/configs/db";
import Cart from "@/models/Cart";
import Product from "@/models/Product";

import { authUser } from "@/utils/auth-server";
import {
  getOrderItemPricing,
  toNumber,
} from "@/utils/productPricing";

import {
  getEmptyCartResponse,
  getPopulatedCartResponse,
} from "@/lib/server/cartResponse";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// ---------- Response ----------

function jsonResponse(data, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
    },
  });
}

function errorResponse(message, status = 422) {
  return jsonResponse(
    {
      success: false,
      error: message,
      message,
    },
    status
  );
}

// ---------- Helpers ----------

function normalizeString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function isValidObjectId(value) {
  return (
    typeof value === "string" &&
    /^[a-fA-F0-9]{24}$/.test(value)
  );
}

function getImageUrl(image) {
  return typeof image === "string"
    ? image
    : image?.url || "";
}

function getItemKey(productId, variantId) {
  return `${String(productId)}:${variantId || "simple"}`;
}

function buildProductSnapshot(product) {
  return {
    title: product.title || "",
    slug: product.slug || "",
    thumbnail: getImageUrl(product.thumbnail),
    sku: product.sku || "",
  };
}

function buildVariantSnapshot(variant) {
  if (!variant) return null;

  return {
    variantId: variant._id,
    name: variant.name || "",
    sku: variant.sku || "",
    image: getImageUrl(variant.image),
  };
}

// ---------- POST /api/cart/sync ----------

export async function POST(request) {
  try {
    await connectToDB();

    const user = await authUser();
    const userId = user?._id || user?.id;

    if (!userId) {
      return errorResponse(
        "برای همگام‌سازی سبد وارد حساب کاربری شوید.",
        401
      );
    }

    let body;

    try {
      body = await request.json();
    } catch {
      return errorResponse("ساختار درخواست نامعتبر است.", 400);
    }

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return errorResponse("اطلاعات درخواست نامعتبر است.", 400);
    }

    if (body.items !== undefined && !Array.isArray(body.items)) {
      return errorResponse("ساختار آیتم‌های سبد نامعتبر است.");
    }

    const incomingItems = body.items || [];
    const sessionId = normalizeString(body.sessionId);

    if (incomingItems.length > 0 && !sessionId) {
      return errorResponse("شناسه سبد مهمان ارسال نشده است.");
    }

    let userCart = await Cart.findOne({ user: userId });

    // درخواست بدون آیتم فقط سبد فعلی را با قیمت تازه برمی‌گرداند.
    if (incomingItems.length === 0) {
      const response = userCart
        ? await getPopulatedCartResponse(userCart._id, user)
        : getEmptyCartResponse();

      return jsonResponse({
        success: true,
        message: "سبد خرید دریافت شد.",
        syncIssues: [],
        ...response,
      });
    }

    const syncIssues = [];
    const normalizedItems = new Map();

    // ورودی فقط شناسه محصول، شناسه تنوع و تعداد را تعیین می‌کند.
    // قیمت‌ها و تخفیف‌های ارسالی کلاینت استفاده نمی‌شوند.
    for (const [index, item] of incomingItems.entries()) {
      const productId = normalizeString(
        item?.productId || item?.product
      ).toLowerCase();

      const rawVariantId =
        item?.variantId ?? item?.variant?.variantId ?? null;

      const variantId =
        rawVariantId === null || rawVariantId === ""
          ? null
          : normalizeString(rawVariantId).toLowerCase();

      const rawQuantity = item?.quantity;

      const validQuantityType =
        typeof rawQuantity === "number" ||
        (typeof rawQuantity === "string" &&
          rawQuantity.trim() !== "");

      const quantity = validQuantityType
        ? Number(rawQuantity)
        : NaN;

      if (
        !isValidObjectId(productId) ||
        (rawVariantId !== null &&
          rawVariantId !== "" &&
          !isValidObjectId(variantId)) ||
        !Number.isSafeInteger(quantity) ||
        quantity < 1
      ) {
        syncIssues.push({
          index,
          productId: productId || null,
          variantId,
          reason: "INVALID_ITEM",
          message: "شناسه یا تعداد این آیتم نامعتبر است.",
        });

        continue;
      }

      const key = getItemKey(productId, variantId);
      const previous = normalizedItems.get(key);

      // ردیف تکراری در یک درخواست دوباره جمع نمی‌شود.
      normalizedItems.set(key, {
        productId,
        variantId,
        quantity: Math.max(previous?.quantity || 0, quantity),
      });
    }

    const productIds = [
      ...new Set(
        [...normalizedItems.values()].map(
          (item) => item.productId
        )
      ),
    ];

    const products = productIds.length
      ? await Product.find({
          _id: { $in: productIds },
        })
          .select(
            [
              "title",
              "slug",
              "sku",
              "thumbnail",
              "price",
              "discountPercent",
              "partnerPrice",
              "partnerDiscountPercent",
              "stock",
              "totalStock",
              "variants",
              "publishStatus",
              "isVariable",
            ].join(" ")
          )
          .lean()
      : [];

    const productMap = new Map(
      products.map((product) => [
        String(product._id),
        product,
      ])
    );

    if (!userCart) {
      userCart = new Cart({
        user: userId,
        items: [],
      });
    }

    const existingItems = new Map(
      userCart.items.map((item) => [
        getItemKey(
          item.product?._id ?? item.product,
          item.variant?.variantId
            ? String(item.variant.variantId)
            : null
        ),
        item,
      ])
    );

    let cartChanged = false;

    for (const incoming of normalizedItems.values()) {
      const { productId, variantId, quantity } = incoming;
      const product = productMap.get(productId);

      if (!product || product.publishStatus !== "published") {
        syncIssues.push({
          productId,
          variantId,
          reason: "PRODUCT_UNAVAILABLE",
          message: "این محصول در حال حاضر قابل خرید نیست.",
        });

        continue;
      }

      if (!product.title || !product.slug) {
        syncIssues.push({
          productId,
          variantId,
          reason: "INCOMPLETE_PRODUCT",
          message: "اطلاعات این محصول کامل نیست.",
        });

        continue;
      }

      let pricing;

      try {
        pricing = getOrderItemPricing(
          product,
          user,
          variantId
        );
      } catch (error) {
        if (error?.message !== "VARIANT_NOT_FOUND") {
          throw error;
        }

        syncIssues.push({
          productId,
          variantId,
          reason: "VARIANT_NOT_FOUND",
          message: "تنوع انتخاب‌شده دیگر معتبر نیست.",
        });

        continue;
      }

      const availableStock = Math.max(
        Math.floor(toNumber(pricing.quantityAvailable)),
        0
      );

      if (availableStock < 1) {
        syncIssues.push({
          productId,
          variantId,
          reason: "OUT_OF_STOCK",
          message: "این محصول ناموجود شده است.",
        });

        continue;
      }

      const key = getItemKey(productId, variantId);
      const existingItem = existingItems.get(key);

      const existingQuantity = Math.max(
        Math.trunc(toNumber(existingItem?.quantity)),
        0
      );

      const requestedQuantity = Math.max(
        existingQuantity,
        quantity
      );

      const mergedQuantity = Math.min(
        requestedQuantity,
        availableStock
      );

      if (mergedQuantity < requestedQuantity) {
        syncIssues.push({
          productId,
          variantId,
          reason: "QUANTITY_ADJUSTED",
          requestedQuantity,
          quantity: mergedQuantity,
          availableStock,
          message:
            `تعداد محصول به ${mergedQuantity.toLocaleString("fa-IR")} عدد موجود کاهش یافت.`,
        });
      }

      const selectedVariant = variantId
        ? product.variants.find(
            (variant) => String(variant._id) === variantId
          )
        : null;

      const values = {
        productSnapshot: buildProductSnapshot(product),
        variant: buildVariantSnapshot(selectedVariant),
        quantity: mergedQuantity,
        price: pricing.basePrice,
        discountPercent: pricing.discountPercent,
        priceType: pricing.priceType,
      };

      if (existingItem) {
        existingItem.productSnapshot = values.productSnapshot;
        existingItem.variant = values.variant;
        existingItem.quantity = values.quantity;
        existingItem.price = values.price;
        existingItem.discountPercent = values.discountPercent;
        existingItem.priceType = values.priceType;
      } else {
        userCart.items.push({
          product: product._id,
          ...values,
        });
      }

      cartChanged = true;
    }

    if (cartChanged) {
      await userCart.save();
    }

    const response = userCart.isNew
      ? getEmptyCartResponse()
      : await getPopulatedCartResponse(userCart._id, user);

    return jsonResponse({
      success: true,
      message:
        syncIssues.length > 0
          ? "همگام‌سازی انجام شد؛ بعضی آیتم‌ها نیاز به بررسی دارند."
          : "سبد خرید با موفقیت همگام‌سازی شد.",
      syncIssues,
      ...response,
    });
  } catch (error) {
    console.error("POST /api/cart/sync error:", error);

    if (
      error?.name === "VersionError" ||
      error?.name === "DocumentNotFoundError" ||
      error?.code === 11000
    ) {
      return errorResponse(
        "سبد خرید هم‌زمان تغییر کرده است؛ دوباره تلاش کنید.",
        409
      );
    }

    if (error?.name === "ValidationError") {
      return errorResponse("اطلاعات سبد خرید معتبر نیست.");
    }

    return errorResponse(
      "خطا در همگام‌سازی سبد خرید",
      500
    );
  }
}