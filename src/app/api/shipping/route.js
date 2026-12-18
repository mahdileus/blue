import { NextResponse } from "next/server";
import connectDB from "@/configs/db";
import ShippingMethod from "@/models/ShippingMethod";

export async function GET() {
  try {
    await connectDB();

    const methods = await ShippingMethod.find({ isActive: true }).sort({
      sortOrder: 1,
      price: 1,
    });

    return NextResponse.json({ shippingMethods: methods });
  } catch (error) {
    console.error("Error fetching shipping methods:", error);
    return NextResponse.json(
      { message: "خطا در دریافت روش‌های ارسال" },
      { status: 500 }
    );
  }
}
