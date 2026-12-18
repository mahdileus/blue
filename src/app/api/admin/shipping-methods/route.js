import { NextResponse } from "next/server";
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

export async function GET() {
  try {
    await connectDB();

    const user = await authAdmin();

    if (!user) {
      return errorResponse("Forbidden", 403);
    }


    const methods = await ShippingMethod.find()
      .sort({
        sortOrder: 1,
        createdAt: -1,
      })
      .lean();

    return successResponse({
      methods,
    });
  } catch (error) {
    console.error("GET /api/admin/shipping-methods error:", error);
    return errorResponse("Server error", 500);
  }
}

export async function POST(req) {
  try {
    await connectDB();

const user = await authAdmin();

if (!user) {
  return errorResponse("Forbidden", 403);
}


    const body = await req.json();

    const { data, error } = validateShippingMethodPayload(body);

    if (error) {
      return errorResponse(error, 400);
    }

    const method = await ShippingMethod.create(data);

    return successResponse(
      {
        method,
      },
      201
    );
  } catch (error) {
    console.error("POST /api/admin/shipping-methods error:", error);
    return errorResponse("Server error", 500);
  }
}
