import { NextResponse } from "next/server";
import connectDB from "@/configs/db";
import Coupon from "@/models/Coupon";
import { authUser } from "@/utils/auth-server";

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

function isAdmin(user) {
  return user && user.role === "admin";
}

function validateCouponPayload(body, isUpdate = false) {
  const data = {};

  if (!isUpdate || body.code !== undefined) {
    if (!body.code || typeof body.code !== "string" || !body.code.trim()) {
      return { error: "Code is required" };
    }

    data.code = body.code.trim().toUpperCase();
  }

  if (!isUpdate || body.discountType !== undefined) {
    if (!["percentage", "fixed"].includes(body.discountType)) {
      return { error: "Invalid discount type" };
    }

    data.discountType = body.discountType;
  }

  if (!isUpdate || body.discountValue !== undefined) {
    const discountValue = Number(body.discountValue);

    if (!Number.isFinite(discountValue) || discountValue < 0) {
      return { error: "Discount value must be a valid number" };
    }

    data.discountValue = discountValue;
  }

  if (body.minOrderAmount !== undefined) {
    const minOrderAmount = Number(body.minOrderAmount);

    if (!Number.isFinite(minOrderAmount) || minOrderAmount < 0) {
      return { error: "Min order amount must be a valid number" };
    }

    data.minOrderAmount = minOrderAmount;
  }

  if (body.maxDiscount !== undefined) {
    if (body.maxDiscount === null) {
      data.maxDiscount = null;
    } else {
      const maxDiscount = Number(body.maxDiscount);

      if (!Number.isFinite(maxDiscount) || maxDiscount < 0) {
        return { error: "Max discount must be a valid number or null" };
      }

      data.maxDiscount = maxDiscount;
    }
  }

  if (body.usageLimit !== undefined) {
    if (body.usageLimit === null) {
      data.usageLimit = null;
    } else {
      const usageLimit = Number(body.usageLimit);

      if (!Number.isInteger(usageLimit) || usageLimit < 0) {
        return { error: "Usage limit must be an integer or null" };
      }

      data.usageLimit = usageLimit;
    }
  }

  if (body.usedCount !== undefined) {
    const usedCount = Number(body.usedCount);

    if (!Number.isInteger(usedCount) || usedCount < 0) {
      return { error: "Used count must be a valid integer" };
    }

    data.usedCount = usedCount;
  }

  if (body.validFrom !== undefined) {
    const validFrom = new Date(body.validFrom);

    if (Number.isNaN(validFrom.getTime())) {
      return { error: "Valid from is invalid" };
    }

    data.validFrom = validFrom;
  }

  if (!isUpdate || body.validUntil !== undefined) {
    const validUntil = new Date(body.validUntil);

    if (Number.isNaN(validUntil.getTime())) {
      return { error: "Valid until is invalid" };
    }

    data.validUntil = validUntil;
  }

  if (body.isActive !== undefined) {
    if (typeof body.isActive !== "boolean") {
      return { error: "isActive must be boolean" };
    }

    data.isActive = body.isActive;
  }

  if (
    data.validFrom &&
    data.validUntil &&
    data.validUntil < data.validFrom
  ) {
    return { error: "validUntil must be greater than validFrom" };
  }

  return { data };
}

export async function GET() {
  try {
    await connectDB();

    const user = await authUser();

    if (!isAdmin(user)) {
      return errorResponse("Forbidden", 403);
    }

    const coupons = await Coupon.find()
      .sort({ createdAt: -1 })
      .lean();

    return successResponse({
      coupons,
    });
  } catch (error) {
    console.error("GET /api/admin/coupons error:", error);
    return errorResponse("Server error", 500);
  }
}

export async function POST(req) {
  try {
    await connectDB();

    const user = await authUser();

    if (!isAdmin(user)) {
      return errorResponse("Forbidden", 403);
    }

    const body = await req.json();

    const { data, error } = validateCouponPayload(body);

    if (error) {
      return errorResponse(error, 400);
    }

    const existingCoupon = await Coupon.findOne({
      code: data.code,
    }).lean();

    if (existingCoupon) {
      return errorResponse("Coupon code already exists", 409);
    }

    const coupon = await Coupon.create(data);

    return successResponse(
      {
        coupon,
      },
      201
    );
  } catch (error) {
    console.error("POST /api/admin/coupons error:", error);
    return errorResponse("Server error", 500);
  }
}
