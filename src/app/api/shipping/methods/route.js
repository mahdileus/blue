import { NextResponse } from "next/server";
import connectDB from "@/configs/db";
import ShippingMethod from "@/models/ShippingMethod";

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

export async function GET() {
  try {
    await connectDB();

    const methods = await ShippingMethod.find({
      isActive: true,
    })
      .sort({
        sortOrder: 1,
        createdAt: -1,
      })
      .lean();

    return successResponse({
      methods,
    });
  } catch (error) {
    console.error("GET /api/shipping/methods error:", error);
    return errorResponse("Server error", 500);
  }
}
