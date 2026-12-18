import { NextResponse } from "next/server";

import connectToDB from "@/configs/db";
import Cart from "@/models/Cart";
import Product from "@/models/Product";

import { authUser } from "@/utils/auth-server";
import { getOrderItemPricing } from "@/utils/productPricing";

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

function getUserId(user) {
  return user?._id || user?.id || null;
}

function getCartQuery(user, sessionId) {
  const userId = getUserId(user);

  return userId
    ? { user: userId }
    : { user: null, sessionId };
}

function getImageUrl(image) {
  if (typeof image === "string") return image;
  return image?.url || "";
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

function isSameCartItem(item, productId, variantId) {
  const sameProduct =
    String(item.product?._id ?? item.product) === productId;

  const savedVariantId = item.variant?.variantId
    ? String(item.variant.variantId)
    : null;

  return sameProduct && savedVariantId === variantId;
}

// ---------- GET /api/cart ----------

export async function GET(request) {
  try {
    await connectToDB();

    const user = await authUser();

    const { searchParams } = new URL(request.url);
    const sessionId = normalizeString(
      searchParams.get("sessionId")
    );

    if (!getUserId(user) && !sessionId) {
      return jsonResponse({
        success: true,
        ...getEmptyCartResponse(),
      });
    }

    const cart = await Cart.findOne(
      getCartQuery(user, sessionId)
    )
      .select("_id")
      .lean();

    if (!cart) {
      return jsonResponse({
        success: true,
        ...getEmptyCartResponse(),
      });
    }

    // بررسی مالکیت با کوئری بالا انجام شده است.
    // قیمت‌ها از محصول فعلی و وضعیت فعلی کاربر محاسبه می‌شوند.
    const response = await getPopulatedCartResponse(
      cart._id,
      user
    );

    return jsonResponse({
      success: true,
      ...response,
    });
  } catch (error) {
    console.error("GET /api/cart error:", error);

    return errorResponse(
      "خطا در دریافت سبد خرید",
      500
    );
  }
}

// ---------- POST /api/cart ----------

export async function POST(request) {
  try {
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

    const productId = normalizeString(body.productId).toLowerCase();
    const sessionId = normalizeString(body.sessionId);

    const hasVariantId =
      body.variantId !== undefined &&
      body.variantId !== null &&
      body.variantId !== "";

    const variantId = hasVariantId
      ? normalizeString(body.variantId).toLowerCase()
      : null;

    if (!isValidObjectId(productId)) {
      return errorResponse("شناسه محصول نامعتبر است.");
    }

    if (hasVariantId && !isValidObjectId(variantId)) {
      return errorResponse("شناسه تنوع محصول نامعتبر است.");
    }

    const rawQuantity = body.quantity ?? 1;

    if (
      !["string", "number"].includes(typeof rawQuantity) ||
      (typeof rawQuantity === "string" && !rawQuantity.trim())
    ) {
      return errorResponse("تعداد محصول نامعتبر است.");
    }

    const quantity = Number(rawQuantity);

    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      return errorResponse(
        "تعداد محصول باید عدد صحیح و بزرگ‌تر از صفر باشد."
      );
    }

    await connectToDB();

    const user = await authUser();

    if (!getUserId(user) && !sessionId) {
      return errorResponse("شناسه سبد مهمان ارسال نشده است.");
    }

    const product = await Product.findById(productId)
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
      .lean();

    if (!product || product.publishStatus !== "published") {
      return errorResponse(
        "محصول موردنظر در دسترس نیست.",
        404
      );
    }

    const hasVariants =
      Array.isArray(product.variants) &&
      product.variants.length > 0;

    if (hasVariants && !variantId) {
      return errorResponse(
        "ابتدا تنوع محصول را انتخاب کنید."
      );
    }

    if (!hasVariants && variantId) {
      return errorResponse(
        "این محصول تنوع ندارد؛ صفحه محصول را تازه‌سازی کنید."
      );
    }

    const selectedVariant = hasVariants
      ? product.variants.find(
          (variant) => String(variant._id) === variantId
        )
      : null;

    if (hasVariants && !selectedVariant) {
      return errorResponse(
        "تنوع انتخاب‌شده یافت نشد.",
        404
      );
    }

    // هیچ قیمت یا تخفیفی از بدنه درخواست پذیرفته نمی‌شود.
    const pricing = getOrderItemPricing(
      product,
      user,
      variantId
    );

    const availableStock = pricing.quantityAvailable;

    if (availableStock < quantity) {
      return errorResponse(
        availableStock <= 0
          ? "این محصول ناموجود است."
          : `حداکثر ${availableStock.toLocaleString("fa-IR")} عدد موجود است.`
      );
    }

    const productSnapshot = buildProductSnapshot(product);
    const variantSnapshot = buildVariantSnapshot(selectedVariant);

    if (!productSnapshot.title || !productSnapshot.slug) {
      return errorResponse(
        "اطلاعات محصول برای افزودن به سبد کامل نیست."
      );
    }

    const query = getCartQuery(user, sessionId);

    let cart = await Cart.findOne(query);

    if (!cart) {
      cart = new Cart({
        ...query,
        items: [],
      });
    }

    const existingItem = cart.items.find((item) =>
      isSameCartItem(item, productId, variantId)
    );

    if (existingItem) {
      const currentQuantity = Number(existingItem.quantity);

      if (
        !Number.isSafeInteger(currentQuantity) ||
        currentQuantity < 1
      ) {
        return errorResponse(
          "تعداد قبلی این آیتم نامعتبر است؛ آن را از سبد حذف و دوباره اضافه کنید.",
          409
        );
      }

      const nextQuantity = currentQuantity + quantity;

      if (!Number.isSafeInteger(nextQuantity)) {
        return errorResponse("تعداد محصول نامعتبر است.");
      }

      if (nextQuantity > availableStock) {
        return errorResponse(
          `با احتساب تعداد داخل سبد، حداکثر ${availableStock.toLocaleString("fa-IR")} عدد قابل خرید است.`
        );
      }

      existingItem.quantity = nextQuantity;
      existingItem.price = pricing.basePrice;
      existingItem.discountPercent = pricing.discountPercent;
      existingItem.priceType = pricing.priceType;
      existingItem.productSnapshot = productSnapshot;
      existingItem.variant = variantSnapshot;
    } else {
      cart.items.push({
        product: product._id,
        productSnapshot,
        variant: variantSnapshot,
        quantity,
        price: pricing.basePrice,
        discountPercent: pricing.discountPercent,
        priceType: pricing.priceType,
      });
    }

    await cart.save();

    // پاسخ تمام آیتم‌ها با قیمت فعلی ساخته می‌شود.
    const response = await getPopulatedCartResponse(
      cart._id,
      user
    );

    return jsonResponse({
      success: true,
      message: "محصول به سبد خرید اضافه شد.",
      ...response,
    });
  } catch (error) {
    console.error("POST /api/cart error:", error);

    if (error?.message === "VARIANT_NOT_FOUND") {
      return errorResponse(
        "تنوع انتخاب‌شده معتبر نیست."
      );
    }

    if (error?.name === "ValidationError") {
      return errorResponse(
        "اطلاعات سبد خرید معتبر نیست."
      );
    }

    if (
      error?.name === "VersionError" ||
      error?.code === 11000
    ) {
      return errorResponse(
        "سبد خرید هم‌زمان تغییر کرده است؛ دوباره تلاش کنید.",
        409
      );
    }

    return errorResponse(
      "خطا در افزودن محصول به سبد خرید",
      500
    );
  }
}