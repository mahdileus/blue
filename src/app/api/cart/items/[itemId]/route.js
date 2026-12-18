import { NextResponse } from "next/server";

import connectToDB from "@/configs/db";
import Cart from "@/models/Cart";
import Product from "@/models/Product";

import { authUser } from "@/utils/auth-server";
import { getOrderItemPricing } from "@/utils/productPricing";

import {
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

function getSessionId(request, body) {
  const { searchParams } = new URL(request.url);

  return (
    normalizeString(body?.sessionId) ||
    normalizeString(searchParams.get("sessionId"))
  );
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

function isPlainBody(body) {
  return (
    body !== null &&
    typeof body === "object" &&
    !Array.isArray(body)
  );
}

function handleRouteError(error, operation) {
  console.error(
    `${operation} /api/cart/items/[itemId] error:`,
    error
  );

  if (error?.message === "VARIANT_NOT_FOUND") {
    return errorResponse(
      "تنوع انتخاب‌شده دیگر معتبر نیست؛ آیتم را حذف و دوباره انتخاب کنید."
    );
  }

  if (error?.name === "ValidationError") {
    return errorResponse("اطلاعات سبد خرید معتبر نیست.");
  }

  if (
    error?.name === "VersionError" ||
    error?.name === "DocumentNotFoundError" ||
    error?.code === 11000
  ) {
    return errorResponse(
      "سبد خرید هم‌زمان تغییر کرده است؛ صفحه را تازه‌سازی و دوباره تلاش کنید.",
      409
    );
  }

  return errorResponse(
    operation === "PATCH"
      ? "خطا در به‌روزرسانی آیتم سبد خرید"
      : "خطا در حذف آیتم سبد خرید",
    500
  );
}

// ---------- PATCH /api/cart/items/[itemId] ----------

export async function PATCH(request, context) {
  try {
    const { itemId } = await context.params;

    if (!isValidObjectId(itemId)) {
      return errorResponse("شناسه آیتم سبد خرید نامعتبر است.");
    }

    let body;

    try {
      body = await request.json();
    } catch {
      return errorResponse("ساختار درخواست نامعتبر است.", 400);
    }

    if (!isPlainBody(body)) {
      return errorResponse("اطلاعات درخواست نامعتبر است.", 400);
    }

    const rawQuantity = body.quantity;

    if (
      !["string", "number"].includes(typeof rawQuantity) ||
      (typeof rawQuantity === "string" && !rawQuantity.trim())
    ) {
      return errorResponse("تعداد محصول نامعتبر است.");
    }

    const quantity = Number(rawQuantity);

    // حذف آیتم از مسیر DELETE انجام می‌شود.
    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      return errorResponse(
        "تعداد محصول باید عدد صحیح و بزرگ‌تر از صفر باشد."
      );
    }

    await connectToDB();

    const user = await authUser();
    const sessionId = getSessionId(request, body);

    if (!getUserId(user) && !sessionId) {
      return errorResponse("شناسه سبد مهمان ارسال نشده است.");
    }

    const cart = await Cart.findOne(
      getCartQuery(user, sessionId)
    );

    if (!cart) {
      return errorResponse("سبد خرید یافت نشد.", 404);
    }

    const item = cart.items.id(itemId);

    if (!item) {
      return errorResponse("آیتم سبد خرید یافت نشد.", 404);
    }

    const product = await Product.findById(item.product)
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
        "این محصول دیگر قابل خرید نیست؛ آن را از سبد حذف کنید.",
        404
      );
    }

    const variantId = item.variant?.variantId
      ? String(item.variant.variantId)
      : null;

    const hasVariants =
      Array.isArray(product.variants) &&
      product.variants.length > 0;

    if (hasVariants && !variantId) {
      return errorResponse(
        "این محصول نیاز به انتخاب تنوع دارد؛ آیتم را حذف و دوباره اضافه کنید."
      );
    }

    if (!hasVariants && variantId) {
      return errorResponse(
        "ساختار محصول تغییر کرده است؛ آیتم را حذف و دوباره اضافه کنید."
      );
    }

    const selectedVariant = hasVariants
      ? product.variants.find(
          (variant) => String(variant._id) === variantId
        )
      : null;

    if (hasVariants && !selectedVariant) {
      return errorResponse(
        "تنوع انتخاب‌شده دیگر موجود نیست؛ آیتم را از سبد حذف کنید.",
        404
      );
    }

    // قیمت فقط از محصول دیتابیس و کاربر احراز هویت‌شده خوانده می‌شود.
    const pricing = getOrderItemPricing(
      product,
      user,
      variantId
    );

    const availableStock = pricing.quantityAvailable;

    if (quantity > availableStock) {
      return errorResponse(
        availableStock <= 0
          ? "این محصول ناموجود شده است."
          : `حداکثر ${availableStock.toLocaleString("fa-IR")} عدد موجود است.`
      );
    }

    item.quantity = quantity;
    item.price = pricing.basePrice;
    item.discountPercent = pricing.discountPercent;
    item.priceType = pricing.priceType;

    item.productSnapshot = buildProductSnapshot(product);
    item.variant = buildVariantSnapshot(selectedVariant);

    await cart.save();

    // پاسخ همه آیتم‌ها با قیمت فعلی ساخته می‌شود.
    const response = await getPopulatedCartResponse(
      cart._id,
      user
    );

    return jsonResponse({
      success: true,
      message: "تعداد آیتم به‌روزرسانی شد.",
      ...response,
    });
  } catch (error) {
    return handleRouteError(error, "PATCH");
  }
}

// ---------- DELETE /api/cart/items/[itemId] ----------

export async function DELETE(request, context) {
  try {
    const { itemId } = await context.params;

    if (!isValidObjectId(itemId)) {
      return errorResponse("شناسه آیتم سبد خرید نامعتبر است.");
    }

    // DELETE می‌تواند بدون بدنه و با sessionId در query ارسال شود.
    const rawBody = await request.text();
    let body = {};

    if (rawBody.trim()) {
      try {
        body = JSON.parse(rawBody);
      } catch {
        return errorResponse("ساختار درخواست نامعتبر است.", 400);
      }

      if (!isPlainBody(body)) {
        return errorResponse("اطلاعات درخواست نامعتبر است.", 400);
      }
    }

    await connectToDB();

    const user = await authUser();
    const sessionId = getSessionId(request, body);

    if (!getUserId(user) && !sessionId) {
      return errorResponse("شناسه سبد مهمان ارسال نشده است.");
    }

    const cart = await Cart.findOne(
      getCartQuery(user, sessionId)
    );

    if (!cart) {
      return errorResponse("سبد خرید یافت نشد.", 404);
    }

    const item = cart.items.id(itemId);

    if (!item) {
      return errorResponse("آیتم سبد خرید یافت نشد.", 404);
    }

    // حذف به وجود محصول یا معتبر بودن تنوع وابسته نیست.
    cart.items.pull(itemId);

    // سند سبد خالی حفظ می‌شود.
    await cart.save();

    const response = await getPopulatedCartResponse(
      cart._id,
      user
    );

    return jsonResponse({
      success: true,
      message: "آیتم از سبد خرید حذف شد.",
      ...response,
    });
  } catch (error) {
    return handleRouteError(error, "DELETE");
  }
}