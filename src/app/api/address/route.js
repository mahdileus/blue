import { NextResponse } from "next/server";
import connectDB from "@/configs/db";
import Address from "@/models/Address";
import User from "@/models/User";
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

function validateAddressPayload(body) {
  const requiredFields = [
    "fullName",
    "phone",
    "province",
    "city",
    "postalCode",
    "addressLine",
  ];

  for (const field of requiredFields) {
    if (!body[field] || typeof body[field] !== "string" || !body[field].trim()) {
      return `${field} is required`;
    }
  }

  return null;
}

export async function GET() {
  try {
    await connectDB();

    const user = await authUser();

    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const addresses = await Address.find({ user: user._id })
      .sort({ isDefault: -1, createdAt: -1 })
      .lean();

    return successResponse({
      addresses,
    });
  } catch (error) {
    console.error("GET /api/address error:", error);
    return errorResponse("Server error", 500);
  }
}

export async function POST(req) {
  try {
    await connectDB();

    const user = await authUser();

    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const body = await req.json();

    const validationError = validateAddressPayload(body);

    if (validationError) {
      return errorResponse(validationError, 400);
    }

    const addressesCount = await Address.countDocuments({
      user: user._id,
    });

    const shouldBeDefault =
      addressesCount === 0 || body.isDefault === true;

    if (shouldBeDefault) {
      await Address.updateMany(
        { user: user._id },
        { $set: { isDefault: false } }
      );
    }

    const address = await Address.create({
      user: user._id,
      fullName: body.fullName.trim(),
      phone: body.phone.trim(),
      province: body.province.trim(),
      city: body.city.trim(),
      postalCode: body.postalCode.trim(),
      addressLine: body.addressLine.trim(),
      plaque: body.plaque?.trim() || "",
      unit: body.unit?.trim() || "",
      isDefault: shouldBeDefault,
    });

    await User.findByIdAndUpdate(user._id, {
      $addToSet: { addresses: address._id },
    });

    return successResponse(
      {
        address,
      },
      201
    );
  } catch (error) {
    console.error("POST /api/address error:", error);
    return errorResponse("Server error", 500);
  }
}
