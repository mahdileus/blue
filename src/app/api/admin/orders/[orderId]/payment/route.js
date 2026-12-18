import { NextResponse } from "next/server";
import mongoose from "mongoose";

import connectToDB from "@/configs/db";
import { authAdmin } from "@/utils/auth-server";
import OrderModel from "@/models/Order";
import { syncPaidOrderToHesabfa } from "@/lib/hesabfa/sync/order-invoice-sync";

const ALLOWED_PAYMENT_STATUSES = [
  "unpaid",
  "pending",
  "paid",
  "failed",
  "refunded",
  "cancelled",
];

const MAX_GATEWAY_LENGTH = 50;
const MAX_AUTHORITY_LENGTH = 150;
const MAX_REF_ID_LENGTH = 100;
const MAX_REFUND_REASON_LENGTH = 1000;

function getOrderPayableAmount(order) {
  return (
    Number(order?.payment?.amount ?? 0) ||
    Number(order?.pricing?.totalPayable ?? 0) ||
    Number(order?.pricing?.totalPrice ?? 0) ||
    0
  );
}

export async function PATCH(req, context) {
  try {
    await connectToDB();

    const admin = await authAdmin(req);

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

    const status =
      typeof body.status === "string" ? body.status.trim().toLowerCase() : "";

    const refId = typeof body.refId === "string" ? body.refId.trim() : "";

    const authority =
      typeof body.authority === "string" ? body.authority.trim() : "";

    const gateway =
      typeof body.gateway === "string" ? body.gateway.trim() : "";

    const refundReason =
      typeof body.refundReason === "string" ? body.refundReason.trim() : "";

    if (!status) {
      return NextResponse.json(
        { message: "وضعیت پرداخت الزامی است" },
        { status: 400 }
      );
    }

    if (!ALLOWED_PAYMENT_STATUSES.includes(status)) {
      return NextResponse.json(
        { message: "وضعیت پرداخت نامعتبر است" },
        { status: 400 }
      );
    }

    if (gateway.length > MAX_GATEWAY_LENGTH) {
      return NextResponse.json(
        {
          message: `gateway نمی‌تواند بیشتر از ${MAX_GATEWAY_LENGTH} کاراکتر باشد`,
        },
        { status: 400 }
      );
    }

    if (authority.length > MAX_AUTHORITY_LENGTH) {
      return NextResponse.json(
        {
          message: `authority نمی‌تواند بیشتر از ${MAX_AUTHORITY_LENGTH} کاراکتر باشد`,
        },
        { status: 400 }
      );
    }

    if (refId.length > MAX_REF_ID_LENGTH) {
      return NextResponse.json(
        {
          message: `refId نمی‌تواند بیشتر از ${MAX_REF_ID_LENGTH} کاراکتر باشد`,
        },
        { status: 400 }
      );
    }

    if (refundReason.length > MAX_REFUND_REASON_LENGTH) {
      return NextResponse.json(
        {
          message: `refundReason نمی‌تواند بیشتر از ${MAX_REFUND_REASON_LENGTH} کاراکتر باشد`,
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

    if (!order.payment) {
      order.payment = {};
    }

    const currentPaymentStatus = order.payment?.status || "unpaid";

    if (currentPaymentStatus === "refunded" && status !== "refunded") {
      return NextResponse.json(
        { message: "امکان تغییر وضعیت پرداخت refunded وجود ندارد" },
        { status: 400 }
      );
    }

    if (status === "refunded" && currentPaymentStatus !== "paid") {
      return NextResponse.json(
        { message: "فقط پرداخت‌های موفق قابلیت refund شدن دارند" },
        { status: 400 }
      );
    }

    const payableAmount = getOrderPayableAmount(order);

    order.payment.status = status;
    order.payment.amount = payableAmount;

    if (gateway) {
      order.payment.gateway = gateway;
    }

    if (authority) {
      order.payment.authority = authority;
    }

    if (refId) {
      order.payment.refId = refId;
    }

    if (status === "paid") {
      if (!order.payment.paidAt) {
        order.payment.paidAt = new Date();
      }

      order.payment.refundedAt = null;
      order.payment.refundReason = "";

      if (order.orderStatus === "pending") {
        order.orderStatus = "processing";
      }
    }

    if (
      status === "unpaid" ||
      status === "failed" ||
      status === "pending" ||
      status === "cancelled"
    ) {
      order.payment.paidAt = null;
      order.payment.refundedAt = null;
      order.payment.refundReason = "";
    }

    if (status === "refunded") {
      order.payment.refundedAt = new Date();
      order.payment.refundReason = refundReason || "";
    }

    await order.save();

    if (status === "paid" && currentPaymentStatus !== "paid") {
      try {
        await syncPaidOrderToHesabfa({ orderId: order._id });
      } catch (hesabfaError) {
        // The local payment update is final; accounting recovery will retry later.
        console.error("Hesabfa admin-paid order sync error:", hesabfaError);
      }
    }

    return NextResponse.json(
      {
        message: "وضعیت پرداخت سفارش با موفقیت بروزرسانی شد",
        payment: {
          orderId: order._id,
          orderNumber: order.orderNumber || "",
          orderStatus: order.orderStatus || "pending",
          method: order.payment?.method || "",
          gateway: order.payment?.gateway || "",
          status: order.payment?.status || "unpaid",
          amount: Number(order.payment?.amount ?? 0) || 0,
          totalPayable:
            Number(order.pricing?.totalPayable ?? order.pricing?.totalPrice ?? 0) ||
            0,
          authority: order.payment?.authority || "",
          refId: order.payment?.refId || "",
          paidAt: order.payment?.paidAt || null,
          refundedAt: order.payment?.refundedAt || null,
          refundReason: order.payment?.refundReason || "",
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("PATCH /api/admin/orders/[orderId]/payment error:", error);

    return NextResponse.json(
      { message: "خطای سرور، لطفاً دوباره تلاش کنید" },
      { status: 500 }
    );
  }
}
