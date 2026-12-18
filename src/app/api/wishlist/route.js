import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { cookies } from "next/headers";

import connectToDB from "@/configs/db";
import Wishlist from "@/models/Wishlist";
import Product from "@/models/Product";
import UserModel from "@/models/User";
import { verifyAccessToken, refreshAccessToken } from "@/utils/auth-server";

async function getAuthenticatedUser() {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;

    if (!token) {
        return {
            error: NextResponse.json(
                {
                    success: false,
                    isAuthenticated: false,
                    data: null,
                    message: "لطفاً وارد حساب کاربری شوید",
                },
                { status: 401 }
            ),
        };
    }

    let payload = verifyAccessToken(token);

    if (!payload) {
        const refreshed = await refreshAccessToken();

        if (!refreshed?.accessToken || !refreshed?.user) {
            return {
                error: NextResponse.json(
                    {
                        success: false,
                        isAuthenticated: false,
                        data: null,
                        message: "توکن منقضی شده است",
                    },
                    { status: 403 }
                ),
            };
        }

        cookieStore.set("token", refreshed.accessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 60 * 60,
            path: "/",
        });

        const user = await UserModel.findOne({ phone: refreshed.user.phone })
            .select("-password -__v")
            .lean();

        if (!user) {
            return {
                error: NextResponse.json(
                    {
                        success: false,
                        isAuthenticated: false,
                        data: null,
                        message: "کاربر یافت نشد!",
                    },
                    { status: 404 }
                ),
            };
        }

        return { user };
    }

    const user = await UserModel.findOne({ phone: payload.phone })
        .select("-password -__v")
        .lean();

    if (!user) {
        return {
            error: NextResponse.json(
                {
                    success: false,
                    isAuthenticated: false,
                    data: null,
                    message: "کاربر یافت نشد!",
                },
                { status: 404 }
            ),
        };
    }

    return { user };
}

export async function GET() {
    try {
        await connectToDB();

        const { user, error } = await getAuthenticatedUser();
        if (error) return error;

        const wishlistItems = await Wishlist.find({ user: user._id })
            .populate({
                path: "product",
            })
            .sort({ createdAt: -1 })
            .lean();

        const products = wishlistItems
            .map((item) => item.product)
            .filter(Boolean);

        const safeProducts = products || [];

        return NextResponse.json(
            {
                success: true,
                message: "علاقه‌مندی‌ها با موفقیت دریافت شد",
                data: JSON.parse(JSON.stringify(safeProducts)),
                count: safeProducts.length,
            },
            { status: 200 }
        );

    } catch (err) {
        console.error("GET /api/wishlist error ->", err);

        return NextResponse.json(
            {
                success: false,
                message: "خطای سرور در دریافت علاقه‌مندی‌ها",
            },
            { status: 500 }
        );
    }
}

export async function POST(req) {
    try {
        await connectToDB();

        const { user, error } = await getAuthenticatedUser();
        if (error) return error;

        const body = await req.json();
        const productId = body?.product;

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

        const product = await Product.findById(productId)
            .select("_id title publishStatus")
            .lean();

        if (!product) {
            return NextResponse.json(
                {
                    success: false,
                    message: "محصول مورد نظر یافت نشد",
                },
                { status: 404 }
            );
        }

        if (product.publishStatus !== "published") {
            return NextResponse.json(
                {
                    success: false,
                    message: "این محصول قابل افزودن به علاقه‌مندی‌ها نیست",
                },
                { status: 400 }
            );
        }

        const existingItem = await Wishlist.findOne({
            user: user._id,
            product: productId,
        }).lean();

        if (existingItem) {
            return NextResponse.json(
                {
                    success: false,
                    message: "این محصول قبلاً به علاقه‌مندی‌ها اضافه شده است",
                },
                { status: 409 }
            );
        }

        await Wishlist.create({
            user: user._id,
            product: productId,
        });

        return NextResponse.json(
            {
                success: true,
                message: "محصول به علاقه‌مندی‌ها اضافه شد",
            },
            { status: 201 }
        );
    } catch (err) {
        console.error("POST /api/wishlist error ->", err);

        if (err?.code === 11000) {
            return NextResponse.json(
                {
                    success: false,
                    message: "این محصول قبلاً به علاقه‌مندی‌ها اضافه شده است",
                },
                { status: 409 }
            );
        }

        return NextResponse.json(
            {
                success: false,
                message: "خطای سرور در افزودن به علاقه‌مندی‌ها",
            },
            { status: 500 }
        );
    }
}

export async function DELETE(req) {
    try {
        await connectToDB();

        const { user, error } = await getAuthenticatedUser();
        if (error) return error;

        const body = await req.json();
        const productId = body?.product;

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

        const deletedItem = await Wishlist.findOneAndDelete({
            user: user._id,
            product: productId,
        });

        if (!deletedItem) {
            return NextResponse.json(
                {
                    success: false,
                    message: "این محصول در علاقه‌مندی‌های شما وجود ندارد",
                },
                { status: 404 }
            );
        }

        return NextResponse.json(
            {
                success: true,
                message: "محصول از علاقه‌مندی‌ها حذف شد",
            },
            { status: 200 }
        );
    } catch (err) {
        console.error("DELETE /api/wishlist error ->", err);

        return NextResponse.json(
            {
                success: false,
                message: "خطای سرور در حذف از علاقه‌مندی‌ها",
            },
            { status: 500 }
        );
    }
}
