import { NextResponse } from "next/server";
import connectToDB from "@/configs/db";
import Category from "@/models/Category";
import CategoryProperty from "@/models/CategoryProperty";

export async function GET(req, { params }) {
  try {
    await connectToDB();
    const { slug } = await params;

    // ۱. پیدا کردن دسته‌بندی بر اساس اسلاگ
    const category = await Category.findOne({ slug }).select("_id parent").lean();

    if (!category) {
      return NextResponse.json(
        { success: false, message: "دسته بندی پیدا نشد" },
        { status: 404 }
      );
    }

    // ۲. پیدا کردن ویژگی‌ها
    // نکته: ما ویژگی‌هایی را می‌خواهیم که مستقیماً متعلق به این دسته هستند
    // و isActive آنها true است.
    
    // اگر در آینده بخواهید ارث‌بری (Inheritance) داشته باشید، 
    // باید ویژگی‌های والدین که appliesToChildren: true دارند را هم اینجا Query کنید.
    const properties = await CategoryProperty.find({
      category: category._id,
      isActive: true,
    })
      .sort({ sortOrder: 1, name: 1 })
      .lean();

    // ۳. جدا کردن ویژگی‌های معمولی و متغیر برای استفاده راحت‌تر در فرانت
    const attributes = properties.filter((p) => p.kind === "attribute");
    const variants = properties.filter((p) => p.kind === "variant");

    return NextResponse.json({
      success: true,
      data: {
        attributes,
        variants,
        all: properties
      },
    });
  } catch (err) {
    console.error("GET Category Properties Error:", err);
    return NextResponse.json(
      { success: false, message: "خطا در دریافت ویژگی‌ها" },
      { status: 500 }
    );
  }
}
