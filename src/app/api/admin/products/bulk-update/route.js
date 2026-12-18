import { NextResponse } from "next/server";
import connectToDB from "@/configs/db";
import Product from "@/models/Product";
import { authAdmin } from "@/utils/auth-server";

const ALLOWED_ACTIONS = [
  "set-publish-status",
  "delete",
  "set-price",
  "increase-price-percent",
  "decrease-price-percent",
  "increase-price-fixed",
  "decrease-price-fixed",
  "set-stock",
  "increase-stock",
  "decrease-stock",
];

export async function PATCH(req) {
  try {
    // ۱. امنیت
    const admin = await authAdmin();
    if (!admin) return NextResponse.json({ message: "دسترسی غیرمجاز" }, { status: 401 });

    await connectToDB();

    const body = await req.json();
    const { ids, action, value } = body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ message: "هیچ محصولی انتخاب نشده است" }, { status: 400 });
    }

    if (!ALLOWED_ACTIONS.includes(action)) {
      return NextResponse.json({ message: "نوع عملیات معتبر نیست" }, { status: 400 });
    }

    // ۲. عملیات حذف گروهی
    if (action === "delete") {
      await Product.deleteMany({ _id: { $in: ids } });
      return NextResponse.json({ message: "محصولات با موفقیت حذف شدند" });
    }

    // ۳. تغییر وضعیت انتشار (سریع با updateMany)
    if (action === "set-publish-status") {
      if (!["published", "draft"].includes(value)) {
        return NextResponse.json({ message: "وضعیت معتبر نیست" }, { status: 400 });
      }
      await Product.updateMany({ _id: { $in: ids } }, { $set: { publishStatus: value } });
      return NextResponse.json({ message: "وضعیت انتشار بروزرسانی شد" });
    }

    // ۴. تغییرات محاسباتی (قیمت و موجودی)
    const numericValue = Number(value);
    if (Number.isNaN(numericValue) || numericValue < 0) {
      return NextResponse.json({ message: "مقدار واردشده معتبر نیست" }, { status: 400 });
    }

    const products = await Product.find({ _id: { $in: ids } });
    
    for (const product of products) {
      // اعمال تغییرات روی متغیرها یا بدنه اصلی
      applyBulkActionToProduct(product, action, numericValue);

      // --- بخش حیاتی: بروزرسانی فیلدهای محاسباتی برای فیلترها ---
      if (product.isVariable && product.variants?.length > 0) {
        const prices = product.variants.map(v => v.price || 0);
        product.priceRange = {
          min: Math.min(...prices),
          max: Math.max(...prices)
        };
        product.totalStock = product.variants.reduce((sum, v) => sum + (v.stock || 0), 0);
        // اگر سیستم پارتر دارید، فیلد partnerPriceRange را هم اینجا آپدیت کنید
      } else {
        product.priceRange = { min: product.price, max: product.price };
        product.totalStock = product.stock || 0;
      }

      await product.save();
    }

    return NextResponse.json({ message: "ویرایش گروهی با موفقیت انجام شد" });

  } catch (error) {
    return NextResponse.json({ message: "خطای سرور: " + error.message }, { status: 500 });
  }
}

function applyBulkActionToProduct(product, action, value) {
  const isPriceAction = action.includes("price");
  const isStockAction = action.includes("stock");

  if (product.isVariable && product.variants?.length > 0) {
    product.variants = product.variants.map((v) => {
      const variantObj = v.toObject?.() || v;
      return {
        ...variantObj,
        price: isPriceAction ? calculatePrice(Number(v.price || 0), action, value) : v.price,
        stock: isStockAction ? calculateStock(Number(v.stock || 0), action, value) : v.stock,
      };
    });
  } else {
    if (isPriceAction) {
      product.price = calculatePrice(Number(product.price || 0), action, value);
    }
    if (isStockAction) {
      product.stock = calculateStock(Number(product.stock || 0), action, value);
    }
  }
}

function calculatePrice(current, action, value) {
  switch (action) {
    case "set-price": return Math.round(value);
    case "increase-price-percent": return Math.round(current + (current * value) / 100);
    case "decrease-price-percent": return Math.max(0, Math.round(current - (current * value) / 100));
    case "increase-price-fixed": return Math.round(current + value);
    case "decrease-price-fixed": return Math.max(0, Math.round(current - value));
    default: return current;
  }
}

function calculateStock(current, action, value) {
  switch (action) {
    case "set-stock": return Math.max(0, Math.round(value));
    case "increase-stock": return Math.max(0, Math.round(current + value));
    case "decrease-stock": return Math.max(0, Math.round(current - value));
    default: return current;
  }
}
