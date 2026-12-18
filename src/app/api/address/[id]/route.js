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

function validateUpdatePayload(body) {
  const allowedFields = [
    "fullName",
    "phone",
    "province",
    "city",
    "postalCode",
    "addressLine",
    "plaque",
    "unit",
    "isDefault",
  ];

  const updateData = {};

  for (const field of allowedFields) {
    if (body[field] !== undefined) {
      if (typeof body[field] === "string") {
        updateData[field] = body[field].trim();
      } else {
        updateData[field] = body[field];
      }
    }
  }

  const requiredFields = [
    "fullName",
    "phone",
    "province",
    "city",
    "postalCode",
    "addressLine",
  ];

  for (const field of requiredFields) {
    if (
      updateData[field] !== undefined &&
      (typeof updateData[field] !== "string" || !updateData[field])
    ) {
      return {
        error: `${field} cannot be empty`,
      };
    }
  }

  if (
    updateData.isDefault !== undefined &&
    typeof updateData.isDefault !== "boolean"
  ) {
    return {
      error: "isDefault must be boolean",
    };
  }

  return {
    updateData,
  };
}

export async function GET(req, { params }) {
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
    }).lean();

    if (!address) {
      return errorResponse("Address not found", 404);
    }

    return successResponse({
      address,
    });
  } catch (error) {
    console.error("GET /api/address/[id] error:", error);
    return errorResponse("Server error", 500);
  }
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

    const body = await req.json();

    const { updateData, error } = validateUpdatePayload(body);

    if (error) {
      return errorResponse(error, 400);
    }

    if (!updateData || Object.keys(updateData).length === 0) {
      return errorResponse("No valid fields to update", 400);
    }

    const address = await Address.findOne({
      _id: id,
      user: user._id,
    });

    if (!address) {
      return errorResponse("Address not found", 404);
    }

    if (updateData.isDefault === true) {
      await Address.updateMany(
        {
          user: user._id,
          _id: { $ne: id },
        },
        {
          $set: { isDefault: false },
        }
      );
    }

    Object.assign(address, updateData);

    await address.save();

    return successResponse({
      address,
    });
  } catch (error) {
    console.error("PATCH /api/address/[id] error:", error);
    return errorResponse("Server error", 500);
  }
}

export async function DELETE(req, { params }) {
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

    const wasDefault = address.isDefault;

    await address.deleteOne();

    if (wasDefault) {
      const nextAddress = await Address.findOne({
        user: user._id,
      }).sort({ createdAt: -1 });

      if (nextAddress) {
        nextAddress.isDefault = true;
        await nextAddress.save();
      }
    }

    return successResponse({
      message: "Address deleted successfully",
    });
  } catch (error) {
    console.error("DELETE /api/address/[id] error:", error);
    return errorResponse("Server error", 500);
  }
}
