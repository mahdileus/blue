import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/configs/db";
import Address from "@/models/Address";
import { authUser } from "@/utils/auth-server";

function validateAddressId(id) {
  return !!id && mongoose.Types.ObjectId.isValid(id);
}

// GET /api/user/addresses/[id] - دریافت یک آدرس
export async function GET(request, { params }) {
  try {
    const user = await authUser();

    if (!user?._id) {
      return NextResponse.json(
        { message: "لطفا وارد شوید" },
        { status: 401 }
      );
    }

    const addressId = params?.id;

    if (!validateAddressId(addressId)) {
      return NextResponse.json(
        { message: "شناسه آدرس نامعتبر است" },
        { status: 400 }
      );
    }

    await connectDB();

    const address = await Address.findOne({
      _id: addressId,
      user: user._id,
      isDeleted: false,
    });

    if (!address) {
      return NextResponse.json(
        { message: "آدرس یافت نشد" },
        { status: 404 }
      );
    }

    return NextResponse.json({ address }, { status: 200 });
  } catch (error) {
    console.error("Error fetching address:", error);

    return NextResponse.json(
      { message: "خطا در دریافت آدرس" },
      { status: 500 }
    );
  }
}

// PUT /api/user/addresses/[id] - ویرایش آدرس
export async function PUT(request, { params }) {
  try {
    const user = await authUser();

    if (!user?._id) {
      return NextResponse.json(
        { message: "لطفا وارد شوید" },
        { status: 401 }
      );
    }

    const addressId = params?.id;

    if (!validateAddressId(addressId)) {
      return NextResponse.json(
        { message: "شناسه آدرس نامعتبر است" },
        { status: 400 }
      );
    }

    const body = await request.json();

    await connectDB();

    const address = await Address.findOne({
      _id: addressId,
      user: user._id,
      isDeleted: false,
    });

    if (!address) {
      return NextResponse.json(
        { message: "آدرس یافت نشد" },
        { status: 404 }
      );
    }

    const updates = {};

    if (body.fullName !== undefined) {
      if (typeof body.fullName !== "string" || !body.fullName.trim()) {
        return NextResponse.json(
          { message: "نام و نام خانوادگی نامعتبر است" },
          { status: 400 }
        );
      }
      updates.fullName = body.fullName.trim();
    }

    if (body.phone !== undefined) {
      if (typeof body.phone !== "string" || !body.phone.trim()) {
        return NextResponse.json(
          { message: "شماره تماس نامعتبر است" },
          { status: 400 }
        );
      }
      updates.phone = body.phone.trim();
    }

    if (body.province !== undefined) {
      if (typeof body.province !== "string" || !body.province.trim()) {
        return NextResponse.json(
          { message: "استان نامعتبر است" },
          { status: 400 }
        );
      }
      updates.province = body.province.trim();
    }

    if (body.city !== undefined) {
      if (typeof body.city !== "string" || !body.city.trim()) {
        return NextResponse.json(
          { message: "شهر نامعتبر است" },
          { status: 400 }
        );
      }
      updates.city = body.city.trim();
    }

    if (body.location !== undefined) {
      if (!body.location) {
        return NextResponse.json(
          { message: "موقعیت آدرس نامعتبر است" },
          { status: 400 }
        );
      }
      updates.location = body.location;
    }

    if (body.autoAddress !== undefined) {
      if (typeof body.autoAddress !== "string") {
        return NextResponse.json(
          { message: "autoAddress نامعتبر است" },
          { status: 400 }
        );
      }
      updates.autoAddress = body.autoAddress.trim();
    }

    if (body.manual !== undefined) {
      if (typeof body.manual !== "string") {
        return NextResponse.json(
          { message: "manual نامعتبر است" },
          { status: 400 }
        );
      }
      updates.manual = body.manual.trim();
    }

    if (body.label !== undefined) {
      if (typeof body.label !== "string" || !body.label.trim()) {
        return NextResponse.json(
          { message: "برچسب آدرس نامعتبر است" },
          { status: 400 }
        );
      }
      updates.label = body.label.trim();
    }

    let shouldUpdateDefault = false;

    if (body.isDefault !== undefined) {
      if (typeof body.isDefault !== "boolean") {
        return NextResponse.json(
          { message: "isDefault نامعتبر است" },
          { status: 400 }
        );
      }

      updates.isDefault = body.isDefault;
      shouldUpdateDefault = body.isDefault;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { message: "داده‌ای برای بروزرسانی ارسال نشده است" },
        { status: 400 }
      );
    }

    if (shouldUpdateDefault) {
      await Address.updateMany(
        {
          user: user._id,
          isDeleted: false,
          _id: { $ne: addressId },
        },
        { $set: { isDefault: false } }
      );
    }

    const updatedAddress = await Address.findByIdAndUpdate(
      addressId,
      { $set: updates },
      { new: true, runValidators: true }
    );

    return NextResponse.json(
      {
        message: "آدرس با موفقیت به‌روزرسانی شد",
        address: updatedAddress,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error updating address:", error);

    return NextResponse.json(
      { message: "خطا در به‌روزرسانی آدرس" },
      { status: 500 }
    );
  }
}

// DELETE /api/user/addresses/[id] - حذف نرم آدرس
export async function DELETE(request, { params }) {
  try {
    const user = await authUser();

    if (!user?._id) {
      return NextResponse.json(
        { message: "لطفا وارد شوید" },
        { status: 401 }
      );
    }

    const addressId = params?.id;

    if (!validateAddressId(addressId)) {
      return NextResponse.json(
        { message: "شناسه آدرس نامعتبر است" },
        { status: 400 }
      );
    }

    await connectDB();

    const address = await Address.findOne({
      _id: addressId,
      user: user._id,
      isDeleted: false,
    });

    if (!address) {
      return NextResponse.json(
        { message: "آدرس یافت نشد" },
        { status: 404 }
      );
    }

    const wasDefault = !!address.isDefault;

    address.isDeleted = true;
    address.isDefault = false;
    await address.save();

    if (wasDefault) {
      const existing = await Address.findOne({
        user: user._id,
        isDeleted: false,
      }).sort({ createdAt: -1 });

      if (existing) {
        existing.isDefault = true;
        await existing.save();
      }
    }

    return NextResponse.json(
      { message: "آدرس حذف شد" },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error deleting address:", error);

    return NextResponse.json(
      { message: "خطا در حذف آدرس" },
      { status: 500 }
    );
  }
}
