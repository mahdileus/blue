import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/configs/db";
import Address from "@/models/Address";
import { authUser } from "@/utils/auth-server";

export async function PATCH(request) {
  try {
    const user = await authUser();

    if (!user?._id) {
      return NextResponse.json(
        { message: "لطفا وارد شوید" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const addressId = typeof body.addressId === "string" ? body.addressId.trim() : "";

    if (!addressId) {
      return NextResponse.json(
        { message: "شناسه آدرس لازم است" },
        { status: 400 }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(addressId)) {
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

    if (address.isDefault) {
      return NextResponse.json(
        {
          message: "این آدرس از قبل پیش‌فرض است",
          address,
        },
        { status: 200 }
      );
    }

    await Address.updateMany(
      { user: user._id, isDeleted: false },
      { $set: { isDefault: false } }
    );

    const updatedAddress = await Address.findByIdAndUpdate(
      addressId,
      { $set: { isDefault: true } },
      { new: true }
    );

    return NextResponse.json(
      {
        message: "آدرس پیش‌فرض با موفقیت تنظیم شد",
        address: updatedAddress,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error setting default address:", error);

    return NextResponse.json(
      { message: "خطا در تنظیم آدرس پیش‌فرض" },
      { status: 500 }
    );
  }
}
