import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/configs/db";
import Address from "@/models/Address";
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

function isValidId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

export async function PATCH(req, { params }) {
  try {
    await connectDB();

    const user = await authUser();

    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const { id } = await params;

    if (!isValidId(id)) {
      return errorResponse("Invalid address id", 400);
    }

    const address = await Address.findOne({
      _id: id,
      user: user._id,
    });

    if (!address) {
      return errorResponse("Address not found", 404);
    }

    await Address.updateMany(
      {
        user: user._id,
        _id: { $ne: id },
      },
      {
        $set: { isDefault: false },
      }
    );

    address.isDefault = true;
    await address.save();

    return successResponse({
      address,
    });
  } catch (error) {
    console.error("PATCH /api/address/[id]/default error:", error);
    return errorResponse("Server error", 500);
  }
}
