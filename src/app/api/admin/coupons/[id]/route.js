import { NextResponse } from "next/server";
import mongoose from "mongoose";
import Coupon from "@/models/Coupon";
import { authUser } from "@/utils/auth-server";
import connectToDB from "@/configs/db";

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

function isValidId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

function validateUpdatePayload(body) {
  const data = {};

  if (body.code !== undefined) {
    if (typeof body.code !== "string" || !body.code.trim()) {
      return { error: "Code cannot be empty" };
    }

    data.code = body.code.trim().toUpperCase();
  }

  if (body.discountType !== undefined) {
    if (!["percentage", "fixed"].includes(body.discountType)) {
      return { error: "Invalid discount type" };
    }

    data.discountType = body.discountType;
  }

  if (body.discountValue !== undefined) {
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

  if (body.validUntil !== undefined) {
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

  return { data };
}

export async function GET(req, { params }) {
  try {
    await connectDB();

    const user = await authUser();

    if (!isAdmin(user)) {
      return errorResponse("Forbidden", 403);
    }

    const { id } = params;

    if (!isValidId(id)) {
      return errorResponse("Invalid coupon id", 400);
    }

    const coupon = await Coupon.findById(id).lean();

    if (!coupon) {
      return errorResponse("Coupon not found", 404);
    }

    return successResponse({
      coupon,
    });
  } catch (error) {
    console.error("GET /api/admin/coupons/[id] error:", error);
    return errorResponse("Server error", 500);
  }
}

export async function PATCH(req, { params }) {
  try {
    await connectDB();

    const user = await authUser();

    if (!isAdmin(user)) {
      return errorResponse("Forbidden", 403);
    }

    const { id } = params;

    if (!isValidId(id)) {
      return errorResponse("Invalid coupon id", 400);
    }

    const body = await req.json();

    const { data, error } = validateUpdatePayload(body);

    if (error) {
      return errorResponse(error, 400);
    }

    if (!data || Object.keys(data).length === 0) {
      return errorResponse("No valid fields to update", 400);
    }

    if (data.code) {
      const existingCoupon = await Coupon.findOne({
        code: data.code,
        _id: { $ne: id },
      }).lean();

      if (existingCoupon) {
        return errorResponse("Coupon code already exists", 409);
      }
    }

    const coupon = await Coupon.findByIdAndUpdate(id, data, {
      new: true,
      runValidators: true,
    });

    if (!coupon) {
      return errorResponse("Coupon not found", 404);
    }

    return successResponse({
      coupon,
    });
  } catch (error) {
    console.error("PATCH /api/admin/coupons/[id] error:", error);
    return errorResponse("Server error", 500);
  }
}

export async function DELETE(req, { params }) {
  try {
    await connectToDB();

    const user = await authUser();

    if (!isAdmin(user)) {
      return errorResponse("Forbidden", 403);
    }

    const { id } = params;

    if (!isValidId(id)) {
      return errorResponse("Invalid coupon id", 400);
    }

    const coupon = await Coupon.findByIdAndDelete(id);

    if (!coupon) {
      return errorResponse("Coupon not found", 404);
    }

    return successResponse({
      message: "Coupon deleted successfully",
    });
  } catch (error) {
    console.error("DELETE /api/admin/coupons/[id] error:", error);
    return errorResponse("Server error", 500);
  }
}
