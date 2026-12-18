import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { cookies } from "next/headers";

import connectToDB from "@/configs/db";
import Wishlist from "@/models/Wishlist";
import UserModel from "@/models/User";
import { verifyAccessToken, refreshAccessToken } from "@/utils/auth-server";

async function getAuthenticatedUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;

  if (!token) {
    return { user: null };
  }

  let payload = verifyAccessToken(token);

  if (!payload) {
    const refreshed = await refreshAccessToken();

    if (!refreshed?.accessToken || !refreshed?.user) {
      return { user: null };
    }

    cookieStore.set("token", refreshed.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60,
      path: "/",
    });

    const user = await UserModel.findOne({ phone: refreshed.user.phone })
      .select("_id phone role")
      .lean();

    return { user: user || null };
  }

  const user = await UserModel.findOne({ phone: payload.phone })
    .select("_id phone role")
    .lean();

  return { user: user || null };
}

export async function GET(req) {
  try {
    await connectToDB();

    const { searchParams } = new URL(req.url);
    const productId = searchParams.get("product");

    if (!productId) {
      return NextResponse.json(
        {
          success: false,
          message: "شناسه محصول الزامی است",
        },
        { status: 400 }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return NextResponse.json(
        {
          success: false,
          message: "شناسه محصول نامعتبر است",
        },
        { status: 400 }
      );
    }

    const { user } = await getAuthenticatedUser();

    if (!user?._id) {
      return NextResponse.json(
        {
          success: true,
          authenticated: false,
          liked: false,
        },
        { status: 200 }
      );
    }

    const exists = await Wishlist.exists({
      user: user._id,
      product: productId,
    });

    return NextResponse.json(
      {
        success: true,
        authenticated: true,
        liked: !!exists,
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("GET /api/wishlist/check error ->", err);

    return NextResponse.json(
      {
        success: false,
        message: "خطای سرور در بررسی علاقه‌مندی",
      },
      { status: 500 }
    );
  }
}
