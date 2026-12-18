import { NextResponse } from "next/server";
import connectToDB from "@/configs/db";
import ProductModel from "@/models/Product";
import { authAdmin } from "@/utils/auth-server";

// هلپر برای فرار از کاراکترهای خاص در ریجکس
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// تولید اسلاگ یکتا برای نسخه کپی
async function generateUniqueSlug(baseSlug) {
  const cleanBaseSlug = `${baseSlug}-copy`;
  const regex = new RegExp(`^${escapeRegex(cleanBaseSlug)}(-[0-9]+)?$`);

  const existingProducts = await ProductModel.find({ slug: regex })
    .select("slug")
    .lean();

  if (!existingProducts.length) return cleanBaseSlug;

  const existingSlugs = existingProducts.map((item) => item.slug);
  let counter = 2;
  let newSlug = `${cleanBaseSlug}-${counter}`;

  while (existingSlugs.includes(newSlug)) {
    counter += 1;
    newSlug = `${cleanBaseSlug}-${counter}`;
  }
  return newSlug;
}

export async function POST(req, { params }) {
  try {
    // ۱. بررسی دسترسی ادمین
    const admin = await authAdmin();
    if (!admin) {
      return NextResponse.json({ message: "دسترسی غیرمجاز" }, { status: 401 });
    }

    await connectToDB();

    // ۲. دریافت ID از پارامترهای روت (هماهنگ با بقیه روت‌های ادمین)
    const { id } = await params;

    const product = await ProductModel.findById(id).lean();

    if (!product) {
      return NextResponse.json(
        { message: "محصول مورد نظر پیدا نشد" },
        { status: 404 }
      );
    }

    // ۳. تولید اسلاگ جدید
    const newSlug = await generateUniqueSlug(product.slug);

    // ۴. جدا کردن فیلدهایی که نباید کپی شوند
    const {
      _id,
      id: oldId,
      createdAt,
      updatedAt,
      __v,
      // فیلدهای محاسباتی حذف شوند تا موقع Save مجدد محاسبه گردند
      priceRange,
      partnerPriceRange,
      totalStock,
      ...productData
    } = product;

    // ۵. ایجاد محصول جدید (Draft کردن محصول کپی شده برای امنیت بیشتر)
    const duplicatedProduct = await ProductModel.create({
      ...productData,
      title: `${product.title} (کپی)`,
      slug: newSlug,
      publishStatus: "draft", // محصول کپی شده مستقیم منتشر نشود
      sku: product.sku ? `${product.sku}-COPY` : undefined, // SKU هم نباید تکراری باشد
      
      // اصلاح متادیتاهای سئو
      seoTitle: product.seoTitle ? `${product.seoTitle} - کپی` : undefined,
    });

    return NextResponse.json(
      {
        success: true,
        message: "محصول با موفقیت تکثیر شد و در حالت پیش‌نویس قرار گرفت",
        product: {
          _id: duplicatedProduct._id,
          title: duplicatedProduct.title,
          slug: duplicatedProduct.slug,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Duplicate product error:", error);

    if (error.code === 11000) {
      return NextResponse.json(
        { message: "خطا: اسلاگ یا SKU تکراری است" },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { message: "خطای داخلی سرور در شبیه‌سازی محصول" },
      { status: 500 }
    );
  }
}
