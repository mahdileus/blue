import { NextResponse } from "next/server";
import connectDB from "@/configs/db";
import Address from "@/models/Address";
import { authUser } from "@/utils/auth-server";

// GET /api/user/addresses - لیست آدرس‌های کاربر
export async function GET() {
  try {
    const user = await authUser();

    if (!user?._id) {
      return NextResponse.json(
        { message: "لطفا وارد شوید" },
        { status: 401 }
      );
    }

    await connectDB();

    const addresses = await Address.find({
      user: user._id,
      isDeleted: false,
    }).sort({ isDefault: -1, createdAt: -1 });

    return NextResponse.json({ addresses }, { status: 200 });
  } catch (error) {
    console.error("Error fetching addresses:", error);

    return NextResponse.json(
      { message: "خطا در دریافت آدرس‌ها" },
      { status: 500 }
    );
  }
}

// POST /api/user/addresses - ایجاد آدرس جدید
export async function POST(request) {
  try {
    const user = await authUser();

    if (!user?._id) {
      return NextResponse.json(
        { message: "لطفا وارد شوید" },
        { status: 401 }
      );
    }

    const body = await request.json();

    const fullName =
      typeof body.fullName === "string" ? body.fullName.trim() : "";
    const phone =
      typeof body.phone === "string" ? body.phone.trim() : "";
    const province =
      typeof body.province === "string" ? body.province.trim() : "";
    const city =
      typeof body.city === "string" ? body.city.trim() : "";
    const autoAddress =
      typeof body.autoAddress === "string" ? body.autoAddress.trim() : "";
    const manual =
      typeof body.manual === "string" ? body.manual.trim() : "";
    const label =
      typeof body.label === "string" && body.label.trim()
        ? body.label.trim()
        : "home";
    const isDefault =
      typeof body.isDefault === "boolean" ? body.isDefault : false;

    const location = body.location;

    if (!fullName || !phone || !province || !city || !location) {
      return NextResponse.json(
        { message: "فیلدهای ضروری را پر کنید" },
        { status: 400 }
      );
    }

    await connectDB();

    const existingCount = await Address.countDocuments({
      user: user._id,
      isDeleted: false,
    });

    const shouldBeDefault = existingCount === 0 ? true : isDefault;

    if (shouldBeDefault) {
      await Address.updateMany(
        { user: user._id, isDeleted: false },
        { $set: { isDefault: false } }
      );
    }

    const address = await Address.create({
      user: user._id,
      fullName,
      phone,
      province,
      city,
      location,
      autoAddress,
      manual,
      label,
      isDefault: shouldBeDefault,
    });

    return NextResponse.json(
      { message: "آدرس با موفقیت اضافه شد", address },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating address:", error);

    return NextResponse.json(
      { message: error.message || "خطا در ایجاد آدرس" },
      { status: 500 }
    );
  }
}
