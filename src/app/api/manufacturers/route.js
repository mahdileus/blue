import { NextResponse } from "next/server";
import connectToDB from "@/configs/db";
import Manufacturer from "@/models/Manufacturer";

// GET /api/manufacturers
export async function GET(req) {
  try {
    await connectToDB();

    const { searchParams } = new URL(req.url);
    const categoryId = searchParams.get("category"); // فیلتر برندهای یک دسته خاص

    // فقط برندهای فعال را نشان می‌دهیم
    const filter = { isActive: true };

    // اگر دسته‌بندی ارسال شده بود، فقط برندهای متصل به آن دسته را پیدا کن
    if (categoryId) {
      filter.categories = categoryId;
    }

    const items = await Manufacturer.find(filter)
      .sort({ title: 1 }) // مرتب‌سازی الفبایی
      .select("title website") // فقط فیلدهای لازم برای کاربر
      .lean();

    return NextResponse.json({
      success: true,
      data: items,
    });
  } catch (err) {
    console.error("GET /api/manufacturers error:", err);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 }
    );
  }
}
