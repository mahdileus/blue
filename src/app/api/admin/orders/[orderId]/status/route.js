import { NextResponse } from "next/server";
import mongoose from "mongoose";

import connectToDB from "@/configs/db";
import { authAdmin } from "@/utils/auth-server";

import OrderModel from "@/models/Order";
import ProductModel from "@/models/Product";
import { notifyOrderStatusChanged } from "../../../../../../../services/notification.events";
const ALLOWED_STATUSES = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
];

function canTransitionOrderStatus(currentStatus, nextStatus) {
  if (currentStatus === nextStatus) return true;

  const transitions = {
    pending: ["processing", "cancelled"],
    processing: ["shipped", "cancelled"],
    shipped: ["delivered", "returned"],
    delivered: ["returned"],
    cancelled: [],
    returned: [],
  };

  return transitions[currentStatus]?.includes(nextStatus) || false;
}

function shouldRestoreInventory(order, nextStatus) {
  if (!["cancelled", "returned"].includes(nextStatus)) return false;
  if (!Array.isArray(order.items) || order.items.length === 0) return false;

  if (order.payment?.method === "cod") return true;

  if (order.payment?.method === "online" && order.payment?.status === "paid") {
    return true;
  }

  return false;
}

async function restoreOrderInventory(order) {
  for (const item of order.items) {
    if (!item?.product || !item?.quantity) continue;

    const quantity = Number(item.quantity) || 0;
    if (quantity <= 0) continue;

    const product = await ProductModel.findById(item.product);

    if (!product) {
      throw new Error("PRODUCT_NOT_FOUND");
    }

    if (
      item.variant?.variantId &&
      Array.isArray(product.variants) &&
      product.variants.length > 0
    ) {
      const variant = product.variants.find(
        (variantItem) =>
          variantItem._id?.toString() === item.variant.variantId?.toString()
      );

      if (!variant) {
        throw new Error("VARIANT_NOT_FOUND");
      }

      variant.stock = (Number(variant.stock) || 0) + quantity;
    } else {
      product.stock = (Number(product.stock) || 0) + quantity;
    }

    product.totalStock = (Number(product.totalStock) || 0) + quantity;
    product.totalSold = Math.max(0, (Number(product.totalSold) || 0) - quantity);

    await product.save({ validateBeforeSave: false });
  }
}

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

    const hasAdminNote = body.adminNote !== undefined;
    const hasTrackingNumber = body.trackingNumber !== undefined;
    const hasTrackingUrl = body.trackingUrl !== undefined;
    const hasCancelReason = body.cancelReason !== undefined;

    const status =
      typeof body.status === "string" ? body.status.trim().toLowerCase() : "";

    const adminNote =
      typeof body.adminNote === "string" ? body.adminNote.trim() : "";

    const trackingNumber =
      typeof body.trackingNumber === "string"
        ? body.trackingNumber.trim()
        : "";

    const trackingUrl =
      typeof body.trackingUrl === "string" ? body.trackingUrl.trim() : "";

    const cancelReason =
      typeof body.cancelReason === "string" ? body.cancelReason.trim() : "";

    if (!status) {
      return NextResponse.json(
        { message: "فیلد status الزامی است" },
        { status: 400 }
      );
    }

    if (!ALLOWED_STATUSES.includes(status)) {
      return NextResponse.json(
        { message: "مقدار status نامعتبر است" },
        { status: 400 }
      );
    }

    if (hasAdminNote && typeof body.adminNote !== "string") {
      return NextResponse.json(
        { message: "adminNote باید رشته باشد" },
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

    if (hasCancelReason && typeof body.cancelReason !== "string") {
      return NextResponse.json(
        { message: "cancelReason باید رشته باشد" },
        { status: 400 }
      );
    }

    if (adminNote.length > 1000) {
      return NextResponse.json(
        { message: "یادداشت ادمین نمی‌تواند بیشتر از ۱۰۰۰ کاراکتر باشد" },
        { status: 400 }
      );
    }

    if (cancelReason.length > 500) {
      return NextResponse.json(
        { message: "دلیل لغو/مرجوعی نمی‌تواند بیشتر از ۵۰۰ کاراکتر باشد" },
        { status: 400 }
      );
    }

    if (trackingNumber.length > 100) {
      return NextResponse.json(
        { message: "کد رهگیری نمی‌تواند بیشتر از ۱۰۰ کاراکتر باشد" },
        { status: 400 }
      );
    }

    if (trackingUrl.length > 500) {
      return NextResponse.json(
        { message: "لینک رهگیری نمی‌تواند بیشتر از ۵۰۰ کاراکتر باشد" },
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

    if (!order.shippingMethod) {
      order.shippingMethod = {};
    }

    const currentStatus = order.orderStatus || "pending";

    if (!canTransitionOrderStatus(currentStatus, status)) {
      return NextResponse.json(
        {
          message: `تغییر وضعیت از "${currentStatus}" به "${status}" مجاز نیست`,
        },
        { status: 400 }
      );
    }

    const inventoryShouldBeRestored =
      currentStatus !== status &&
      shouldRestoreInventory(order, status) &&
      !["cancelled", "returned"].includes(currentStatus);

    if (inventoryShouldBeRestored) {
      try {
        await restoreOrderInventory(order);
      } catch (error) {
        if (error.message === "PRODUCT_NOT_FOUND") {
          return NextResponse.json(
            {
              message: "یکی از محصولات سفارش یافت نشد و عملیات انجام نشد",
            },
            { status: 404 }
          );
        }

        if (error.message === "VARIANT_NOT_FOUND") {
          return NextResponse.json(
            {
              message: "تنوع یکی از محصولات سفارش یافت نشد و عملیات انجام نشد",
            },
            { status: 404 }
          );
        }

        throw error;
      }
    }

    if (status === "processing") {
      if (order.payment?.method === "online" && order.payment?.status !== "paid") {
        return NextResponse.json(
          {
            message:
              "سفارش آنلاین فقط پس از پرداخت موفق می‌تواند وارد مرحله پردازش شود",
          },
          { status: 400 }
        );
      }
    }

    if (status === "shipped") {
      if (hasTrackingNumber) {
        order.shippingMethod.trackingNumber = trackingNumber;
      }

      if (hasTrackingUrl) {
        order.shippingMethod.trackingUrl = trackingUrl;
      }

      if (!order.shippingMethod.shippedAt) {
        order.shippingMethod.shippedAt = new Date();
      }
    }

    if (status === "delivered") {
      if (!order.shippingMethod.shippedAt) {
        order.shippingMethod.shippedAt = new Date();
      }

      if (!order.shippingMethod.deliveredAt) {
        order.shippingMethod.deliveredAt = new Date();
      }

      if (order.payment?.method === "cod" && order.payment?.status !== "paid") {
        order.payment.status = "paid";
        order.payment.paidAt = new Date();
      }
    }

    if (status === "cancelled") {
      order.cancelledAt = order.cancelledAt || new Date();
      order.cancelReason = cancelReason || order.cancelReason || "لغو توسط ادمین";

      if (
        order.payment?.status === "pending" ||
        order.payment?.status === "unpaid"
      ) {
        order.payment.status = "cancelled";
      }
    }

    if (status === "returned") {
      order.cancelReason =
        cancelReason || order.cancelReason || "مرجوعی توسط ادمین";
    }

    if (hasAdminNote) {
      order.adminNote = adminNote;
    }

    const statusChanged = currentStatus !== status;

    order.orderStatus = status;

    await order.save();

    if (statusChanged) {
      try {
        await notifyOrderStatusChanged({
          userId: order.user,
          orderId: order._id,
          status: order.orderStatus,
        });
      } catch (notificationError) {
        console.error("Order status notification error:", notificationError);
      }
    }
    return NextResponse.json(
      {
        message: "وضعیت سفارش با موفقیت بروزرسانی شد",
        order: {
          _id: order._id,
          orderNumber: order.orderNumber || "",
          orderStatus: order.orderStatus || "pending",
          adminNote: order.adminNote || "",
          paymentStatus: order.payment?.status || "unpaid",
          paidAt: order.payment?.paidAt || null,
          shippedAt: order.shippingMethod?.shippedAt || null,
          deliveredAt: order.shippingMethod?.deliveredAt || null,
          trackingNumber: order.shippingMethod?.trackingNumber || "",
          trackingUrl: order.shippingMethod?.trackingUrl || "",
          cancelledAt: order.cancelledAt || null,
          cancelReason: order.cancelReason || "",
          updatedAt: order.updatedAt,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("PATCH /api/admin/orders/[orderId]/status error:", error);

    return NextResponse.json(
      { message: "خطای سرور، لطفاً دوباره تلاش کنید" },
      { status: 500 }
    );
  }
}
