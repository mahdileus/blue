import { NextResponse } from "next/server";
import mongoose from "mongoose";

import connectToDB from "@/configs/db";
import { authUser } from "@/utils/auth-server";
import OrderModel from "@/models/Order";

/**
 * این helper فعلاً mock و ساده است
 * بعداً به درگاه واقعی وصل می‌شود
 */
async function createOnlinePaymentRequest({ order }) {
  const authority = `TEST-${Date.now()}`;

  return {
    success: true,
    authority,
    paymentUrl: `https://gateway.example.com/pay/${authority}`,
    gateway: order.payment?.gateway || "test-gateway",
  };
}

export async function POST(req) {
  try {
    await connectToDB();

    const user = await authUser();

    if (!user) {
      return NextResponse.json(
        { message: "ابتدا وارد حساب کاربری خود شوید" },
        { status: 401 }
      );
    }

    let body = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }

    const orderId =
      typeof body.orderId === "string" ? body.orderId.trim() : "";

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

    const order = await OrderModel.findOne({
      _id: orderId,
      user: user._id,
    });

    if (!order) {
      return NextResponse.json(
        { message: "سفارش مورد نظر یافت نشد" },
        { status: 404 }
      );
    }

    if (order.payment?.method !== "online") {
      return NextResponse.json(
        { message: "این سفارش برای پرداخت آنلاین نیست" },
        { status: 400 }
      );
    }

    if (order.orderStatus !== "pending") {
      return NextResponse.json(
        { message: "فقط سفارش‌های pending قابلیت شروع پرداخت دارند" },
        { status: 400 }
      );
    }

    if (order.orderStatus === "cancelled") {
      return NextResponse.json(
        { message: "این سفارش لغو شده است" },
        { status: 400 }
      );
    }

    if (order.payment?.status === "paid") {
      return NextResponse.json(
        {
          message: "این سفارش قبلاً پرداخت شده است",
          order: {
            _id: order._id,
            orderNumber: order.orderNumber,
            orderStatus: order.orderStatus,
            paymentStatus: order.payment?.status || "paid",
            authority: order.payment?.authority || "",
            refId: order.payment?.refId || "",
          },
        },
        { status: 200 }
      );
    }

    const paymentRequest = await createOnlinePaymentRequest({ order });

    if (!paymentRequest.success) {
      return NextResponse.json(
        { message: "ایجاد درخواست پرداخت ناموفق بود" },
        { status: 400 }
      );
    }

    order.payment.authority = paymentRequest.authority;
    order.payment.gateway = paymentRequest.gateway || order.payment?.gateway || "";
    order.payment.status = "pending";

    await order.save();

    return NextResponse.json(
      {
        message: "لینک پرداخت با موفقیت ایجاد شد",
        payment: {
          orderId: order._id,
          orderNumber: order.orderNumber,
          authority: order.payment.authority,
          gateway: order.payment.gateway,
          amount:
            Number(order.payment?.amount) ||
            Number(order.pricing?.totalPrice) ||
            0,
          paymentUrl: paymentRequest.paymentUrl,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("POST /api/orders/online/init error:", error);

    return NextResponse.json(
      { message: "خطای سرور، لطفاً دوباره تلاش کنید" },
      { status: 500 }
    );
  }
}
