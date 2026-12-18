import { NextResponse } from "next/server";
import mongoose from "mongoose";

import connectToDB from "@/configs/db";
import { authAdmin } from "@/utils/auth-server";
import OrderModel from "@/models/Order";

const MAX_ADMIN_NOTE_LENGTH = 2000;

export async function PATCH(req, context) {
  try {
    await connectToDB();

    const admin = await authAdmin();

    if (!admin) {
      return NextResponse.json(
        { message: "دسترسی غیرمجاز" },
        { status: 401 }
      );
    }

    const { orderId } = await context.params;

    if (!orderId) {
      return NextResponse.json(
        { message: "شناسه سفارش الزامی است" },
        { status: 400 }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return NextResponse.json(
        { message: "شناسه سفارش نامعتبر است" },
        { status: 400 }
      );
    }

    let body = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }

    if (
      body.adminNote !== undefined &&
      typeof body.adminNote !== "string"
    ) {
      return NextResponse.json(
        { message: "adminNote باید رشته باشد" },
        { status: 400 }
      );
    }

    const adminNote =
      typeof body.adminNote === "string" ? body.adminNote.trim() : "";

    if (adminNote.length > MAX_ADMIN_NOTE_LENGTH) {
      return NextResponse.json(
        {
          message: `یادداشت ادمین نمی‌تواند بیشتر از ${MAX_ADMIN_NOTE_LENGTH} کاراکتر باشد`,
        },
        { status: 400 }
      );
    }

    const order = await OrderModel.findById(orderId);

    if (!order) {
      return NextResponse.json(
        { message: "سفارش مورد نظر یافت نشد" },
        { status: 404 }
      );
    }

    order.adminNote = adminNote;

    await order.save();

    return NextResponse.json(
      {
        message: "یادداشت ادمین با موفقیت بروزرسانی شد",
        note: {
          orderId: order._id,
          orderNumber: order.orderNumber || "",
          adminNote: order.adminNote || "",
          updatedAt: order.updatedAt,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("PATCH /api/admin/orders/[orderId]/note error:", error);

    return NextResponse.json(
      { message: "خطای سرور، لطفاً دوباره تلاش کنید" },
      { status: 500 }
    );
  }
}
