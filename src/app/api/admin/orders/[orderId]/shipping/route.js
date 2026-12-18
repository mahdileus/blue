import { NextResponse } from "next/server";
import mongoose from "mongoose";

import connectToDB from "@/configs/db";
import { authAdmin } from "@/utils/auth-server";
import OrderModel from "@/models/Order";

const MAX_METHOD_NAME_LENGTH = 100;
const MAX_TRACKING_NUMBER_LENGTH = 100;
const MAX_TRACKING_URL_LENGTH = 500;
const MAX_METHOD_LENGTH = 50;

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

    const hasMethod = body.method !== undefined;
    const hasMethodName = body.methodName !== undefined;
    const hasCost = body.cost !== undefined;
    const hasTrackingNumber = body.trackingNumber !== undefined;
    const hasTrackingUrl = body.trackingUrl !== undefined;
    const hasShippedAt = body.shippedAt !== undefined;
    const hasDeliveredAt = body.deliveredAt !== undefined;

    const method =
      typeof body.method === "string" ? body.method.trim() : "";

    const methodName =
      typeof body.methodName === "string" ? body.methodName.trim() : "";

    const trackingNumber =
      typeof body.trackingNumber === "string"
        ? body.trackingNumber.trim()
        : "";

    const trackingUrl =
      typeof body.trackingUrl === "string"
        ? body.trackingUrl.trim()
        : "";

    const cost =
      body.cost !== undefined && body.cost !== null
        ? Number(body.cost)
        : null;

    if (hasMethod && typeof body.method !== "string") {
      return NextResponse.json(
        { message: "method باید رشته باشد" },
        { status: 400 }
      );
    }

    if (hasMethodName && typeof body.methodName !== "string") {
      return NextResponse.json(
        { message: "methodName باید رشته باشد" },
        { status: 400 }
      );
    }

    if (hasTrackingNumber && typeof body.trackingNumber !== "string") {
      return NextResponse.json(
        { message: "trackingNumber باید رشته باشد" },
        { status: 400 }
      );
    }

    if (hasTrackingUrl && typeof body.trackingUrl !== "string") {
      return NextResponse.json(
        { message: "trackingUrl باید رشته باشد" },
        { status: 400 }
      );
    }

    if (hasMethod && method.length > MAX_METHOD_LENGTH) {
      return NextResponse.json(
        { message: `method نمی‌تواند بیشتر از ${MAX_METHOD_LENGTH} کاراکتر باشد` },
        { status: 400 }
      );
    }

    if (hasMethodName && methodName.length > MAX_METHOD_NAME_LENGTH) {
      return NextResponse.json(
        { message: `methodName نمی‌تواند بیشتر از ${MAX_METHOD_NAME_LENGTH} کاراکتر باشد` },
        { status: 400 }
      );
    }

    if (hasTrackingNumber && trackingNumber.length > MAX_TRACKING_NUMBER_LENGTH) {
      return NextResponse.json(
        {
          message: `trackingNumber نمی‌تواند بیشتر از ${MAX_TRACKING_NUMBER_LENGTH} کاراکتر باشد`,
        },
        { status: 400 }
      );
    }

    if (hasTrackingUrl && trackingUrl.length > MAX_TRACKING_URL_LENGTH) {
      return NextResponse.json(
        {
          message: `trackingUrl نمی‌تواند بیشتر از ${MAX_TRACKING_URL_LENGTH} کاراکتر باشد`,
        },
        { status: 400 }
      );
    }

    if (hasCost && (Number.isNaN(cost) || cost < 0)) {
      return NextResponse.json(
        { message: "cost نامعتبر است" },
        { status: 400 }
      );
    }

    let parsedShippedAt = undefined;
    if (hasShippedAt) {
      if (body.shippedAt === null || body.shippedAt === "") {
        parsedShippedAt = null;
      } else if (typeof body.shippedAt === "string") {
        const date = new Date(body.shippedAt);
        if (Number.isNaN(date.getTime())) {
          return NextResponse.json(
            { message: "فرمت shippedAt نامعتبر است" },
            { status: 400 }
          );
        }
        parsedShippedAt = date;
      } else {
        return NextResponse.json(
          { message: "shippedAt باید رشته تاریخ، null یا رشته خالی باشد" },
          { status: 400 }
        );
      }
    }

    let parsedDeliveredAt = undefined;
    if (hasDeliveredAt) {
      if (body.deliveredAt === null || body.deliveredAt === "") {
        parsedDeliveredAt = null;
      } else if (typeof body.deliveredAt === "string") {
        const date = new Date(body.deliveredAt);
        if (Number.isNaN(date.getTime())) {
          return NextResponse.json(
            { message: "فرمت deliveredAt نامعتبر است" },
            { status: 400 }
          );
        }
        parsedDeliveredAt = date;
      } else {
        return NextResponse.json(
          { message: "deliveredAt باید رشته تاریخ، null یا رشته خالی باشد" },
          { status: 400 }
        );
      }
    }

    const order = await OrderModel.findById(orderId);

    if (!order) {
      return NextResponse.json(
        { message: "سفارش مورد نظر یافت نشد" },
        { status: 404 }
      );
    }

    if (!order.shippingMethod) {
      order.shippingMethod = {};
    }

    if (hasMethod) {
      order.shippingMethod.method = method;
    }

    if (hasMethodName) {
      order.shippingMethod.methodName = methodName;
    }

    if (hasCost) {
      order.shippingMethod.cost = cost;
    }

    if (hasTrackingNumber) {
      order.shippingMethod.trackingNumber = trackingNumber;
    }

    if (hasTrackingUrl) {
      order.shippingMethod.trackingUrl = trackingUrl;
    }

    if (hasShippedAt) {
      order.shippingMethod.shippedAt = parsedShippedAt;
    }

    if (hasDeliveredAt) {
      order.shippingMethod.deliveredAt = parsedDeliveredAt;
    }

    await order.save();

    return NextResponse.json(
      {
        message: "اطلاعات ارسال سفارش با موفقیت بروزرسانی شد",
        shippingMethod: {
          orderId: order._id,
          orderNumber: order.orderNumber || "",
          method: order.shippingMethod?.method || "",
          methodName: order.shippingMethod?.methodName || "",
          cost: Number(order.shippingMethod?.cost ?? 0) || 0,
          trackingNumber: order.shippingMethod?.trackingNumber || "",
          trackingUrl: order.shippingMethod?.trackingUrl || "",
          shippedAt: order.shippingMethod?.shippedAt || null,
          deliveredAt: order.shippingMethod?.deliveredAt || null,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("PATCH /api/admin/orders/[orderId]/shipping error:", error);

    return NextResponse.json(
      { message: "خطای سرور، لطفاً دوباره تلاش کنید" },
      { status: 500 }
    );
  }
}
