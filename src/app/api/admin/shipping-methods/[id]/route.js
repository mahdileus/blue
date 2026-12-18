import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/configs/db";
import ShippingMethod from "@/models/ShippingMethod";
import { authAdmin } from "@/utils/auth-server";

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

function validateShippingMethodPayload(body, isUpdate = false) {
  const data = {};

  if (!isUpdate || body.name !== undefined) {
    if (!body.name || typeof body.name !== "string" || !body.name.trim()) {
      return {
        error: "Name is required",
      };
    }

    data.name = body.name.trim();
  }

  if (!isUpdate || body.price !== undefined) {
    const price = Number(body.price);

    if (!Number.isFinite(price) || price < 0) {
      return {
        error: "Price must be a valid positive number",
      };
    }

    data.price = price;
  }

  if (!isUpdate || body.freeShippingThreshold !== undefined) {
    const freeShippingThreshold = Number(body.freeShippingThreshold ?? 0);

    if (!Number.isFinite(freeShippingThreshold) || freeShippingThreshold < 0) {
      return {
        error: "Free shipping threshold must be a valid positive number",
      };
    }

    data.freeShippingThreshold = freeShippingThreshold;
  }

  if (body.description !== undefined) {
    data.description =
      typeof body.description === "string" ? body.description.trim() : "";
  }

  if (body.icon !== undefined) {
    data.icon = typeof body.icon === "string" ? body.icon.trim() : "truck";
  }

  if (body.sortOrder !== undefined) {
    const sortOrder = Number(body.sortOrder);

    if (!Number.isFinite(sortOrder)) {
      return {
        error: "Sort order must be a valid number",
      };
    }

    data.sortOrder = sortOrder;
  }

  if (body.isActive !== undefined) {
    if (typeof body.isActive !== "boolean") {
      return {
        error: "isActive must be boolean",
      };
    }

    data.isActive = body.isActive;
  }

  if (body.estimatedDays !== undefined) {
    const min = Number(body.estimatedDays?.min ?? 1);
    const max = Number(body.estimatedDays?.max ?? 3);

    if (!Number.isFinite(min) || !Number.isFinite(max) || min < 0 || max < min) {
      return {
        error: "Estimated days is invalid",
      };
    }

    data.estimatedDays = {
      min,
      max,
    };
  }

  return {
    data,
  };
}

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

export async function GET(req, { params }) {
  try {
    await connectDB();

    const user = await authAdmin();

    if (!user) {
      return errorResponse("Forbidden", 403);
    }


    const { id } = await params;

    if (!isValidObjectId(id)) {
      return errorResponse("Invalid shipping method id", 400);
    }

    const method = await ShippingMethod.findById(id).lean();

    if (!method) {
      return errorResponse("Shipping method not found", 404);
    }

    return successResponse({
      method,
    });
  } catch (error) {
    console.error("GET /api/admin/shipping-methods/[id] error:", error);
    return errorResponse("Server error", 500);
  }
}

export async function PUT(req, { params }) {
  try {
    await connectDB();

    const user = await authAdmin();

    if (!user) {
      return errorResponse("Forbidden", 403);
    }


    const { id } = await params;

    if (!isValidObjectId(id)) {
      return errorResponse("Invalid shipping method id", 400);
    }

    const body = await req.json();

    const { data, error } = validateShippingMethodPayload(body, true);

    if (error) {
      return errorResponse(error, 400);
    }

    const method = await ShippingMethod.findByIdAndUpdate(id, data, {
      new: true,
      runValidators: true,
    }).lean();

    if (!method) {
      return errorResponse("Shipping method not found", 404);
    }

    return successResponse({
      method,
    });
  } catch (error) {
    console.error("PUT /api/admin/shipping-methods/[id] error:", error);
    return errorResponse("Server error", 500);
  }
}

export async function DELETE(req, { params }) {
  try {
    await connectDB();

    const user = await authAdmin();

    if (!user) {
      return errorResponse("Forbidden", 403);
    }


    const { id } = await params;

    if (!isValidObjectId(id)) {
      return errorResponse("Invalid shipping method id", 400);
    }

    const method = await ShippingMethod.findByIdAndDelete(id).lean();

    if (!method) {
      return errorResponse("Shipping method not found", 404);
    }

    return successResponse({
      message: "Shipping method deleted successfully",
    });
  } catch (error) {
    console.error("DELETE /api/admin/shipping-methods/[id] error:", error);
    return errorResponse("Server error", 500);
  }
}
