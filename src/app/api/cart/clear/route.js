import { NextResponse } from "next/server";
import connectToDB from "@/configs/db";
import Cart from "@/models/Cart";
import { authUser } from "@/utils/auth-server";

function getCartQuery(user, sessionId) {
  return user ? { user: user._id } : { user: null, sessionId };
}

export async function DELETE(request) {
  try {
    await connectToDB();

    const user = await authUser();
    const body = await request.json().catch(() => ({}));
    const sessionId = body?.sessionId || null;

    if (!user && !sessionId) {
      return NextResponse.json(
        { error: "sessionId الزامی است" },
        { status: 422 }
      );
    }

    const query = getCartQuery(user, sessionId);
    const deletedCart = await Cart.findOneAndDelete(query);

    if (!deletedCart) {
      return NextResponse.json({
        success: true,
        message: "سبد خرید از قبل خالی است",
      });
    }

    return NextResponse.json({
      success: true,
      message: "سبد خرید با موفقیت خالی شد",
    });
  } catch (error) {
    console.error("DELETE /api/cart/clear error:", error);
    return NextResponse.json(
      { error: "خطا در خالی کردن سبد خرید" },
      { status: 500 }
    );
  }
}
