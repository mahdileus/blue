import { NextResponse } from "next/server";
import connectToDB from "@/configs/db";
import Product from "@/models/Product";
import CategoryProperty from "@/models/CategoryProperty";
import { authUser } from "@/utils/auth-server";

export async function GET(request, { params }) {
  try {
    await connectToDB();
    const { slug } = await params;

    // پیدا کردن محصول منتشر شده
    const product = await Product.findOne({ slug, publishStatus: "published" })
      .populate("category", "title slug path")
      .populate("manufacturer", "title slug website")
      .lean();

    if (!product) {
      return NextResponse.json({ success: false, message: "محصول یافت نشد" }, { status: 404 });
    }

    // بررسی سطح دسترسی کاربر برای نمایش قیمت (Partner یا عادی)
    const user = await authUser();
    const isPartner = user?.role === "partner";

    // غنی‌سازی اطلاعات ویژگی‌ها (Attributes)
    // تبدیل slugهای ویژگی به نام نمایشی و واحد
    const propertySlugs = Object.keys(product.attributes || {});
    const propertiesInfo = await CategoryProperty.find({ 
      slug: { $in: propertySlugs } 
    }).select("name slug unit").lean();

    const enrichedAttributes = propertySlugs.map(slug => {
      const prop = propertiesInfo.find(p => p.slug === slug);
      return {
        label: prop?.name || slug,
        value: product.attributes[slug],
        unit: prop?.unit || ""
      };
    });

    // محصولات مرتبط (بر اساس دسته بندی یکسان)
    const relatedProducts = await Product.find({
      category: product.category._id,
      _id: { $ne: product._id },
      publishStatus: "published"
    })
      .select("title slug price thumbnail")
      .limit(4)
      .lean();

    // آماده‌سازی دیتای نهایی
    const responseData = {
      ...product,
      attributes: enrichedAttributes,
      relatedProducts,
      pricing: {
        isPartner,
        displayPrice: isPartner && product.partnerPrice ? product.partnerPrice : product.price,
        displayDiscount: isPartner ? product.partnerDiscountPercent : product.discountPercent,
      }
    };

    return NextResponse.json({ success: true, data: responseData });
  } catch (error) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
