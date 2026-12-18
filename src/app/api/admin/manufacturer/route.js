import { NextResponse } from "next/server";
import connectToDB from "@/configs/db";
import Category from "@/models/Category";
import Manufacturer from "@/models/Manufacturer";
import { authAdmin } from "@/utils/auth-server";

export async function GET(req) {
  try {
    const admin = await authAdmin();
    if (!admin) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });

    await connectToDB();

    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q");
    const isActive = searchParams.get("isActive");
    const categoryId = searchParams.get("categoryId");

    const filter = {};
    if (typeof isActive === "string") filter.isActive = isActive === "true";
    if (q) filter.title = { $regex: q.trim(), $options: "i" };
    if (categoryId) filter.categories = categoryId; // فیلتر برندهای یک دسته خاص

    const items = await Manufacturer.find(filter)
      .sort({ title: 1 }) // مرتب‌سازی الفبایی معمولاً برای برند بهتر است
      .populate("categories", "title") // نمایش نام دسته‌ها در لیست ادمین
      .lean();

    return NextResponse.json({ success: true, data: items });
  } catch (err) {
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const admin = await authAdmin();
    if (!admin) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });

    await connectToDB();

    // تشخیص نوع داده ورودی (JSON یا FormData)
    const contentType = req.headers.get("content-type") || "";
    let data = {};
    let logoFile = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      data = {
        title: formData.get("title"),
        slug: formData.get("slug"), // اضافه شده برای هماهنگی با فرانت
        website: formData.get("website"),
        isActive: formData.get("isActive") === "true",
        categories: formData.get("categories") ? JSON.parse(formData.get("categories")) : [],
      };
      logoFile = formData.get("logo"); // دریافت فایل لوگو
    } else {
      data = await req.json();
    }

    const { title, slug, website, categories, isActive } = data;

    if (!title || String(title).trim().length < 2) {
      return NextResponse.json({ success: false, message: "عنوان برند الزامی است" }, { status: 400 });
    }

    // --- منطق آپلود عکس (لوگو) در اینجا قرار می‌گیرد ---
    let logoUrl = ""; 
    if (logoFile) {
       // اینجا باید منطق آپلود فایل در Cloudinary یا پوشه public را بنویسید
       // logoUrl = await uploadService(logoFile);
    }

    const created = await Manufacturer.create({
      title: String(title).trim(),
      slug: String(slug || "").trim().toLowerCase(), // ذخیره اسلاگ
      website: String(website || "").trim(),
      categories: categories || [],
      isActive: isActive !== undefined ? Boolean(isActive) : true,
      logo: logoUrl, // اگر در مدل فیلد لوگو دارید
    });

    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (err) {
    console.error("POST Error:", err); // برای عیب‌یابی در کنسول سرور
    return NextResponse.json({ success: false, message: "Server error: " + err.message }, { status: 500 });
  }
}
