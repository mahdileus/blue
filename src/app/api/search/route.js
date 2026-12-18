import { NextResponse } from "next/server";
import connectToDB from "@/configs/db";
import ProductModel from "@/models/Product";

function escapeRegex(text = "") {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeProduct(product) {
  const hasDiscount = Number(product.discountPercent || 0) > 0;

  const finalPrice = hasDiscount
    ? Math.round(product.price * (1 - product.discountPercent / 100))
    : product.price;

  return {
    _id: product._id,
    type: "product",
    title: product.title || "",
    slug: product.slug || "",
    thumbnail: product.thumbnail || "/images/default-product.png",
    shortDescription: product.shortDescription || "",
    price: Number(product.price || 0),
    discountPercent: Number(product.discountPercent || 0),
    finalPrice,
    hasDiscount,
  };
}

export async function GET(req) {
  try {
    await connectToDB();

    const { searchParams } = new URL(req.url);
    const q = (searchParams.get("q") || "").trim();

    if (!q || q.length < 2) {
      return NextResponse.json({
        products: [],
        total: 0,
      });
    }

    const safeRegex = new RegExp(escapeRegex(q), "i");

    const products = await ProductModel.find({
      publishStatus: "published",
      $or: [
        { title: safeRegex },
        { shortDescription: safeRegex },
        { tags: { $in: [safeRegex] } },
      ],
    })
      .select("_id title slug thumbnail shortDescription price discountPercent")
      .sort({ createdAt: -1 })
      .limit(6)
      .lean();

    const normalizedProducts = products.map(normalizeProduct);

    return NextResponse.json({
      products: normalizedProducts,
      total: normalizedProducts.length,
    });
  } catch (error) {
    console.error("GET /api/search error:", error);

    return NextResponse.json(
      {
        products: [],
        total: 0,
        message: "خطای سرور",
      },
      { status: 500 }
    );
  }
}
