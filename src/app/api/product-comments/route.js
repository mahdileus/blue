import connectToDB from "@/configs/db";
import ProductComment from "@/models/ProductComment";
import Product from "@/models/Product";
import { authUser } from "@/utils/auth-server";
import mongoose from "mongoose";

const isObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

export async function POST(req) {
  try {
    await connectToDB();
    const user = await authUser();
    if (!user) return Response.json({ message: "Unauthorized" }, { status: 401 });

    const body = await req.json();

    const productId = body.product?.toString();
    const text = body.text?.toString().trim();
    const rating = Number(body.rating || 5);

    if (!productId || !isObjectId(productId)) {
      return Response.json({ error: "شناسه محصول نامعتبر است" }, { status: 422 });
    }

    if (!text || text.length < 3) {
      return Response.json({ error: "متن کامنت خیلی کوتاه است" }, { status: 422 });
    }

    if (rating < 1 || rating > 5) {
      return Response.json({ error: "امتیاز باید بین 1 تا 5 باشد" }, { status: 422 });
    }

    const product = await Product.findById(productId).select("_id");
    if (!product) {
      return Response.json({ error: "محصول یافت نشد" }, { status: 404 });
    }

    const comment = await ProductComment.create({
      product: productId,
      user: user._id,
      text,
      rating,
    });

    return Response.json(
      { success: true, message: "کامنت ثبت شد و پس از تایید نمایش داده می‌شود", comment },
      { status: 201 }
    );
  } catch (e) {
    return Response.json(
      { error: process.env.NODE_ENV === "development" ? e.message : "خطای سرور" },
      { status: 500 }
    );
  }
}

export async function GET(req) {
  try {
    await connectToDB();

    const { searchParams } = new URL(req.url);
    const product = searchParams.get("product");
    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") || 10)));

    const query = { approved: true };

    if (product) {
      if (!isObjectId(product)) {
        return Response.json({ error: "شناسه محصول نامعتبر است" }, { status: 422 });
      }
      query.product = product;
    }

    const comments = await ProductComment.find(query)
      .populate("user", "name image")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    const total = await ProductComment.countDocuments(query);

    return Response.json({
      success: true,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      comments,
    });
  } catch (e) {
    return Response.json(
      { error: process.env.NODE_ENV === "development" ? e.message : "خطای سرور" },
      { status: 500 }
    );
  }
}
