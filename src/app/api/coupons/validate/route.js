import { NextResponse } from "next/server";
import connectDB from "@/configs/db";
import Coupon from "@/models/Coupon";
import Cart from "@/models/Cart";
import { authUser } from "@/utils/auth-server";
import { calculateCouponDiscount } from "@/lib/coupons/calculateCouponDiscount";

function errorResponse(message, status = 400) {
  return NextResponse.json(
    {
      success: false,
      message,
    },
    { status }
  );
}

function successResponse(data, status = 200) {
  return NextResponse.json(
    {
      success: true,
      data,
    },
    { status }
  );
}

function calculateCartSubtotal(cart) {
  if (!cart || !Array.isArray(cart.items) || cart.items.length === 0) {
    return 0;
  }

  return cart.items.reduce((total, item) => {
    const price = Number(item.price || 0);
    const discount = Number(item.discount || 0);
    const quantity = Number(item.quantity || 0);

    const finalPrice = Math.max(price - discount, 0);

    return total + finalPrice * quantity;
  }, 0);
}

export async function POST(req) {
  try {
    await connectDB();

    const user = await authUser();

    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const body = await req.json();
    const code = body.code?.trim()?.toUpperCase();

    if (!code) {
      return errorResponse("Coupon code is required", 400);
    }

    const cart = await Cart.findOne({ user: user._id }).lean();

    if (!cart || !cart.items || cart.items.length === 0) {
      return errorResponse("Cart is empty", 400);
    }

    const subtotal = calculateCartSubtotal(cart);

    const coupon = await Coupon.findOne({
      code,
      isActive: true,
    }).lean();

    const result = calculateCouponDiscount({
      coupon,
      subtotal,
    });

    if (!result.valid) {
      return errorResponse(result.message, 400);
    }

    return successResponse({
      code,
      subtotal,
      discountAmount: result.discountAmount,
      finalSubtotal: Math.max(subtotal - result.discountAmount, 0),
      coupon: result.coupon,
    });
  } catch (error) {
    console.error("POST /api/coupons/validate error:", error);
    return errorResponse("Server error", 500);
  }
}
