import { NextResponse } from "next/server";
import connectToDB from "@/configs/db";
import Category from "@/models/Category";

function toPlain(doc) {
  return JSON.parse(JSON.stringify(doc));
}

// GET /api/categories/[slug]
export async function GET(req, { params }) {
  try {
    await connectToDB();

    const { slug } = await params;

    if (!slug || typeof slug !== "string") {
      return NextResponse.json(
        { success: false, message: "اسلاگ نامعتبر است" },
        { status: 400 }
      );
    }

    const category = await Category.findOne({
      slug,
      isActive: true,
    }).lean();

    if (!category) {
      return NextResponse.json(
        { success: false, message: "دسته‌بندی پیدا نشد" },
        { status: 404 }
      );
    }

    const children = await Category.find({
      parent: category._id,
      isActive: true,
    })
      .sort({ sortOrder: 1, title: 1 })
      .lean();

    return NextResponse.json({
      success: true,
      data: {
        ...toPlain(category),
        children: toPlain(children),
      },
    });
  } catch (err) {
    console.error("GET /api/categories/[slug] error:", err);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 }
    );
  }
}
