// src/app/api/admin/notifications/send/route.js
import { NextResponse } from "next/server";
import Notification from "@/models/Notification";
import User from "@/models/User";
import { authAdmin } from "@/utils/auth-server";
import connectToDB from "@/configs/db";

export async function POST(req) {
  try {
    await connectToDB();

    const admin = await authAdmin(req);
    if (!admin) {
      return NextResponse.json(
        { message: "دسترسی غیرمجاز" },
        { status: 401 }
      );
    }

    const body = await req.json();

    const userId = body?.userId;
    const title = body?.title?.trim();
    const message = body?.message?.trim();
    const type = body?.type || "info";
    const link = body?.link || null;
    const metadata = body?.metadata || {};

    if (!userId || !title || !message) {
      return NextResponse.json(
        { message: "اطلاعات ارسالی ناقص است" },
        { status: 400 }
      );
    }

    const user = await User.findById(userId).select("_id name phone");
    if (!user) {
      return NextResponse.json(
        { message: "کاربر یافت نشد" },
        { status: 404 }
      );
    }

    const allowedTypes = [
      "info",
      "success",
      "warning",
      "error",
      "order",
      "ticket",
      "system",
      "promotion",
    ];

    const safeType = allowedTypes.includes(type) ? type : "info";

    const notification = await Notification.create({
      recipient: user._id,
      sender: admin._id || admin.id || null,
      title,
      message,
      type: safeType,
      link,
      isRead: false,
      readAt: null,
      metadata: {
        orderId: metadata?.orderId || null,
        ticketId: metadata?.ticketId || null,
        productId: metadata?.productId || null,
      },
    });

    return NextResponse.json(
      {
        message: "نوتیف با موفقیت ارسال شد",
        notification,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/admin/notifications/send error:", error);
    return NextResponse.json(
      {
        message:
          error?.message || "خطای داخلی سرور",
      },
      { status: 500 }
    );
  }
}
